import { Inject, Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { encoding_for_model } from '@dqbd/tiktoken';
import { openai } from '@ai-sdk/openai';
import { streamText, generateText, tool, stepCountIs } from 'ai';
import { z } from 'zod';
import { CreateMessageDto } from './dto/create-message.dto';
import { Chat, ChatMessage, MessageRole, PrismaService } from '@time-tracking-app/database';

@Injectable()
export class ChatService {
  private encoder: ReturnType<typeof encoding_for_model>;
  private readonly MODEL = 'gpt-4o-mini';
  private readonly MAX_TOKENS = 100000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly chatGateway: ChatGateway,
    @Inject('AI_SDK_SYSTEM_PROMPT') private readonly systemPrompt: string
  ) {
    this.encoder = encoding_for_model('gpt-4o-mini');
  }

  async createMessage(data: CreateMessageDto, userId: string) {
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
      await this.prisma.chat.update({ where: { id: chatId }, data: { title } });
    }

    const formattedHistory = messages.map(m => ({ role: m.role, content: m.content }));
    const messagesForLLM = [
      ...this.trimChatHistory(formattedHistory, this.systemPrompt),
      { role: MessageRole.user, content: userMessage },
    ];

    await this.prisma.chatMessage.create({
      data: { chatId, role: MessageRole.user, content: userMessage },
    });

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

    this.generateResponseFromAI({ chatId, messages: messagesForLLM, createdAt, messageId });
  }

  async createChat(userId: string): Promise<string> {
    const existingEmptyChat = await this.prisma.chat.findFirst({
      where: {
        userId,
        messages: {
          none: {},
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (existingEmptyChat) {
      return existingEmptyChat.id;
    }
    const chat = await this.prisma.chat.create({
      data: {
        userId,
        title: 'New Chat',
      },
    });
    return chat.id;
  }

  async getChats(userId: string): Promise<Chat[]> {
    return this.prisma.chat.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async getChatMessages(chatId: string, userId: string): Promise<ChatMessage[]> {
    const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) throw new NotFoundException('Chat not found');
    if (chat.userId !== userId) throw new ForbiddenException('Access denied');

    return this.prisma.chatMessage.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async deleteChat(chatId: string, userId: string): Promise<void> {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
    });
    if (!chat) throw new NotFoundException('Chat not found');
    if (chat.userId !== userId) throw new ForbiddenException('Access denied');

    await this.prisma.$transaction([
      this.prisma.chatMessage.deleteMany({ where: { chatId } }),
      this.prisma.chat.delete({ where: { id: chatId } }),
    ]);
  }

  private async generateResponseFromAI({ chatId, messages, createdAt, messageId }) {
    const result = streamText({
      model: openai(this.MODEL),
      messages,
      system: this.systemPrompt,
      temperature: 0.7,
      tools: this.getTools(),
      stopWhen: stepCountIs(5),
      maxRetries: 3,
    });

    let finalText = '';
    let hasError = false;

    try {
      for await (const part of result.fullStream) {
        const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
        if (!chat) {
          break;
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

        if (part.type === 'tool-call') {
          console.log(`🔧 Tool called: ${part.toolName}`, part.input);
        }

        if (part.type === 'tool-result') {
          console.log(`✅ Tool result: ${part.toolName}`, part.output);
        }
      }
    } catch (error) {
      console.error('AI streaming error:', error);
      hasError = true;
      finalText = 'Something went wrong. Please try again.';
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

    const chatStillExists = await this.prisma.chat.findUnique({ where: { id: chatId } });
    if (!chatStillExists) return;

    await this.prisma.chatMessage.create({
      data: { id: messageId, chatId, role: MessageRole.assistant, content: finalText },
    });

    if (!hasError) {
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
  }

  private getTools() {
    return {
      getEmployees: tool({
        description: `
          Retrieves employees from the database with their technologies and projects.
          Use this for ANY question about employees, team members, developers, designers, etc.
          Can filter by: specific technology name, technology type, availability, position.
          Always call this tool before answering employee-related questions.
        `,
        inputSchema: z.object({
          technology: z
            .string()
            .optional()
            .describe('Filter by exact technology name, e.g. "React", "Node.js", "Figma"'),

          technologyType: z
            .enum(['BACKEND', 'FRONTEND', 'GENERAL', 'DESIGN', 'AI'])
            .optional()
            .describe('Filter by technology category. Use for queries like "backend developers"'),

          availableOnly: z
            .boolean()
            .optional()
            .describe('If true, return only employees with no active projects'),

          position: z
            .enum([
              'DEVELOPER',
              'DESIGNER',
              'PROJECT_MANAGER',
              'QA',
              'TEAM_LEAD',
              'TECH_LEAD',
              'HELPER',
              'OTHER',
            ])
            .optional()
            .describe('Filter by position in projects'),
        }),

        execute: async ({ technology, technologyType, availableOnly, position }) => {
          const cleanTechnology = technology?.trim();

          const employees = await this.prisma.user.findMany({
            where: {
              status: 'ACTIVE',

              ...(cleanTechnology && {
                technologies: {
                  some: {
                    technology: {
                      name: { equals: cleanTechnology, mode: 'insensitive' },
                    },
                  },
                },
              }),

              ...(technologyType && {
                technologies: {
                  some: {
                    technology: { type: technologyType },
                  },
                },
              }),

              ...(position && {
                projects: { some: { position: position } },
              }),

              ...(availableOnly && {
                projects: { none: { status: 'ACTIVE' } },
              }),
            },

            select: {
              id: true,
              realName: true,
              username: true,
              position: true,
              workFormat: true,

              technologies: {
                select: {
                  rating: true,
                  technology: {
                    select: { name: true, type: true },
                  },
                },
                orderBy: { rating: 'desc' },
              },

              projects: {
                where: { status: 'ACTIVE' },
                select: {
                  position: true,
                  status: true,
                  project: {
                    select: { name: true, status: true },
                  },
                },
              },
            },
          });
          const maxResult = await this.prisma.userProject.groupBy({
            by: ['userId'],
            where: { status: 'ACTIVE' },
            _count: { projectId: true },
            orderBy: { _count: { projectId: 'desc' } },
            take: 1,
          });

          const maxProjectsInDB = maxResult[0]?._count.projectId ?? 1;

          const employeesWithWorkload = employees.map(emp => {
            const workloadPercentage = Math.round((emp.projects.length / maxProjectsInDB) * 100);
            return {
              ...emp,
              activeProjectsCount: emp.projects.length,
              isAvailable: emp.projects.length === 0,
              workloadPercentage,
            };
          });

          const availableCount = employeesWithWorkload.filter(emp => emp.isAvailable).length;

          const averageWorkload = employeesWithWorkload.length
            ? Math.round(
                employeesWithWorkload.reduce((sum, emp) => sum + emp.workloadPercentage, 0) /
                  employeesWithWorkload.length
              )
            : 0;

          if (employees.length === 0 && technology) {
            const similar = await this.prisma.user.findMany({
              where: { status: 'ACTIVE' },
              select: {
                realName: true,
                technologies: {
                  select: {
                    rating: true,
                    technology: { select: { name: true, type: true } },
                  },
                  orderBy: { rating: 'desc' },
                  take: 3,
                },
              },
              take: 5,
            });

            return {
              found: [],
              notFoundMessage: `No employees found with "${technology}" skill`,
              suggestions: similar,
            };
          }

          return {
            found: employeesWithWorkload,
            summary: {
              totalFound: employeesWithWorkload.length,
              availableCount,
              averageWorkload,
            },
          };
        },
      }),
    };
  }

  private async generateChatTitle(userMessage: string): Promise<string> {
    try {
      const response = await generateText({
        model: openai(this.MODEL),
        system:
          'Generate a concise chat title (max 5 words) based on the user message. Only the title, no quotes.',
        prompt: `Message: "${userMessage}"`,
        temperature: 0.5,
      });
      return response.text || 'New Chat';
    } catch {
      return 'New Chat';
    }
  }

  private trimChatHistory(
    history: Array<{ role: MessageRole; content: string }>,
    systemPrompt: string
  ) {
    const headTokens = `system: ${systemPrompt}`;
    const blocks = [headTokens, ...history.map(m => `${m.role}: ${m.content}`)];

    const totalTokens = blocks.reduce((sum, b) => sum + this.encoder.encode(b).length, 0);

    if (totalTokens <= this.MAX_TOKENS) return history;

    const trimmed = [...history];
    while (trimmed.length > 0) {
      trimmed.shift();
      const candidateBlocks = [headTokens, ...trimmed.map(m => `${m.role}: ${m.content}`)];
      const tokens = candidateBlocks.reduce((sum, b) => sum + this.encoder.encode(b).length, 0);
      if (tokens <= this.MAX_TOKENS) break;
    }

    return trimmed;
  }
}
