import { Inject, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { encoding_for_model } from '@dqbd/tiktoken';
import { openai } from '@ai-sdk/openai';
import { streamText, generateText, stepCountIs } from 'ai';
import { CreateMessageDto } from './dto/create-message.dto';
import { Chat, ChatMessage, MessageRole, PrismaService } from '@time-tracking-app/database';
import { WorkloadAggregator } from '../workload/workload.aggregator';
import { buildChatTools } from './tools/chat.tools';
import { ResponseValidator } from './chat.validator';
import { ScoringService } from './scoring/scoring.service';
import { ScoringResult } from './scoring/scoring.types';

type LlmMessage = { role: MessageRole; content: string };

@Injectable()
export class ChatService {
  private readonly encoder: ReturnType<typeof encoding_for_model>;
  private readonly MODEL = 'gpt-4o';
  private readonly MAX_TOKENS = 100_000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly chatGateway: ChatGateway,
    private readonly workloadAggregator: WorkloadAggregator,
    private readonly responseValidator: ResponseValidator,
    private readonly scoringService: ScoringService,
    @Inject('AI_SDK_SYSTEM_PROMPT') private readonly systemPrompt: string
  ) {
    this.encoder = encoding_for_model('gpt-4o');
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  async createMessage(data: CreateMessageDto, userId: string): Promise<void> {
    const { userMessage, chatId } = data;

    const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) throw new NotFoundException('Chat not found');
    if (chat.userId !== userId) throw new ForbiddenException('Access denied');

    const messages = await this.prisma.chatMessage.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
    });

    if (!messages.length) {
      const title = await this.generateChatTitle(userMessage);
      try {
        await this.prisma.chat.update({ where: { id: chatId }, data: { title } });
      } catch {
        // Chat may have been deleted between findUnique and update — safe to ignore
      }
    }

    await this.prisma.chatMessage.create({
      data: { chatId, role: MessageRole.user, content: userMessage },
    });

    const history: LlmMessage[] = messages.map(m => ({ role: m.role, content: m.content }));
    const messagesForLLM: LlmMessage[] = [
      ...this.trimChatHistory(history, this.systemPrompt),
      { role: MessageRole.user, content: userMessage },
    ];

    const messageId = crypto.randomUUID();
    const createdAt = new Date();

    this.chatGateway.emitMessage(chatId, {
      id: messageId,
      chatId,
      role: MessageRole.assistant,
      content: '',
      isComplete: false,
      createdAt,
      updatedAt: new Date(),
    });

    void this.streamAIResponse({
      chatId,
      messages: messagesForLLM,
      createdAt,
      messageId,
      userMessage,
    });
  }

  async createChat(userId: string): Promise<string> {
    const emptyChat = await this.prisma.chat.findFirst({
      where: { userId, messages: { none: {} } },
      orderBy: { createdAt: 'desc' },
    });
    if (emptyChat) return emptyChat.id;

    const chat = await this.prisma.chat.create({ data: { userId, title: 'New Chat' } });
    return chat.id;
  }

  async getChats(userId: string): Promise<Chat[]> {
    return this.prisma.chat.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async getChatMessages(chatId: string, userId: string): Promise<ChatMessage[]> {
    const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) throw new NotFoundException('Chat not found');
    if (chat.userId !== userId) throw new ForbiddenException('Access denied');

    return this.prisma.chatMessage.findMany({ where: { chatId }, orderBy: { createdAt: 'asc' } });
  }

  async deleteChat(chatId: string, userId: string): Promise<void> {
    const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) throw new NotFoundException('Chat not found');
    if (chat.userId !== userId) throw new ForbiddenException('Access denied');

    await this.prisma.$transaction([
      this.prisma.chatMessage.deleteMany({ where: { chatId } }),
      this.prisma.chat.delete({ where: { id: chatId } }),
    ]);

    this.chatGateway.emitChatDeleted(chatId);
  }

  // ─── AI streaming ─────────────────────────────────────────────────────────────

  private async streamAIResponse({
    chatId,
    messages,
    createdAt,
    messageId,
    userMessage,
  }: {
    chatId: string;
    messages: LlmMessage[];
    createdAt: Date;
    messageId: string;
    userMessage: string;
  }): Promise<void> {
    let finalText = '';
    let dbErrorOccurred = false;
    const toolResults: Record<string, unknown>[] = [];
    let scoringData: ScoringResult | null = null;

    try {
      const stream = streamText({
        model: openai(this.MODEL),
        messages,
        system: this.systemPrompt,
        temperature: 0.5,
        tools: buildChatTools(this.prisma, this.workloadAggregator, this.scoringService),
        toolChoice: 'auto',
        stopWhen: stepCountIs(6),
        maxRetries: 3,
      });

      for await (const part of stream.fullStream) {
        if (!(await this.chatExists(chatId))) return;

        if (part.type === 'tool-call') {
          console.log(`[tool-call] ${part.toolName}`, JSON.stringify(part.input, null, 2));
        }

        if (part.type === 'tool-result') {
          const out = part.output as Record<string, unknown> | undefined;
          if (out?.status === 'error' && out?.code === 'DB_ERROR') {
            dbErrorOccurred = true;
          } else if (out) {
            toolResults.push({ toolName: part.toolName, data: out });

            // ── Capture scoring data ─────────────────────────────────
            if (out.scoring) {
              scoringData = out.scoring as ScoringResult;
            }
          }
          console.log(`[tool-result] ${part.toolName}`, JSON.stringify(part.output, null, 2));
        }

        if (part.type === 'text-delta') {
          finalText += part.text;
          this.chatGateway.emitMessage(chatId, {
            id: messageId,
            chatId,
            role: MessageRole.assistant,
            content: finalText,
            isComplete: false,
            createdAt,
            updatedAt: new Date(),
          });
        }

        if (part.type === 'error') {
          dbErrorOccurred = true;
        }
      }
    } catch (err) {
      console.error('[ChatService] AI streaming error:', err);
      dbErrorOccurred = true;
    }

    if (dbErrorOccurred || !finalText.trim()) {
      finalText = 'Unable to retrieve data right now. Please try again.';
    }

    // ─── Validator step ──────────────────────────────────────────────────────
    if (!dbErrorOccurred && toolResults.length > 0 && finalText.trim()) {
      try {
        const validation = await this.responseValidator.validate(
          toolResults,
          finalText,
          userMessage
        );

        if (!validation.isValid && validation.correctedResponse) {
          console.log('[Validator] Issues found:', validation.issues);
          finalText = validation.correctedResponse;

          this.chatGateway.emitMessage(chatId, {
            id: messageId,
            chatId,
            role: MessageRole.assistant,
            content: finalText,
            isComplete: false,
            createdAt,
            updatedAt: new Date(),
          });
        } else {
          console.log('[Validator] Response is valid.');
        }
      } catch (validationError) {
        console.error('[ChatService] Validator error (passing through original):', validationError);
      }
    }

    if (!dbErrorOccurred && finalText.trim()) {
      // Ensure blank line before each employee card, project card, and section
      finalText = finalText.replace(/(?<!\n)\n(👤)/g, '\n\n👤');
      finalText = finalText.replace(/(?<!\n)\n(🗂)/g, '\n\n🗂');
      finalText = finalText.replace(/(?<!\n)\n(⚠️ \*\*Warnings)/g, '\n\n⚠️ **Warnings');
      finalText = finalText.replace(/(?<!\n)\n(> 👥)/g, '\n\n> 👥');
      finalText = finalText.replace(/(?<!\n)\n(> 🗂)/g, '\n\n> 🗂');
      finalText = finalText.replace(/(?<!\n)\n(> 🏆)/g, '\n\n> 🏆');
      finalText = finalText.replace(/(?<!\n)\n(✅ \*\*Self)/g, '\n\n✅ **Self');
      // Ensure blank line after load/status lines before next card
      finalText = finalText.replace(/(📊 Load[^\n]*)\n(👤)/g, '$1\n\n👤');
      finalText = finalText.replace(/(📌[^\n]*)\n(👤)/g, '$1\n\n👤');
    }

    if (scoringData && !dbErrorOccurred) {
      try {
        const scoringJson = JSON.stringify(scoringData);
        finalText += `\n\n<!-- SCORING_DATA:${scoringJson}:END_SCORING_DATA -->`;
      } catch (err) {
        console.error('[ChatService] Failed to serialize scoring data:', err);
      }
    }

    if (!(await this.chatExists(chatId))) return;

    await this.prisma.chatMessage.create({
      data: { id: messageId, chatId, role: MessageRole.assistant, content: finalText },
    });

    this.chatGateway.emitMessage(chatId, {
      id: messageId,
      chatId,
      role: MessageRole.assistant,
      content: finalText,
      isComplete: true,
      createdAt,
      updatedAt: new Date(),
    });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private async chatExists(chatId: string): Promise<boolean> {
    const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
    return !!chat;
  }

  private async generateChatTitle(userMessage: string): Promise<string> {
    try {
      const { text } = await generateText({
        model: openai(this.MODEL),
        system:
          'Generate a concise chat title (max 5 words) based on the user message. Only the title, no quotes.',
        prompt: `Message: "${userMessage}"`,
        temperature: 0.2,
      });
      return text || 'New Chat';
    } catch {
      return 'New Chat';
    }
  }

  private trimChatHistory(history: LlmMessage[], systemPrompt: string): LlmMessage[] {
    const systemTokens = this.encoder.encode(`system: ${systemPrompt}`).length;
    const historyTokens = history.map(m => this.encoder.encode(`${m.role}: ${m.content}`).length);

    let total = systemTokens + historyTokens.reduce((s, n) => s + n, 0);
    if (total <= this.MAX_TOKENS) return history;

    const trimmed = [...history];
    while (trimmed.length > 0 && total > this.MAX_TOKENS) {
      total -= historyTokens.shift()!;
      trimmed.shift();
    }
    return trimmed;
  }
}
