import { useChatStore } from './store';

export const useSendMessageSelector = () => useChatStore(s => s.sendMessage);
export const useCurrentChatSelector = () => useChatStore(s => s.currentChatId);
export const useSetCurrentChatSelector = () => useChatStore(s => s.setCurrentChatId);
export const useSetCurrentMessagesSelector = () => useChatStore(s => s.setCurrentMessages);
export const useCurrentMessagesSelector = () => useChatStore(s => s.currentMessages);
export const useLoadingSelector = () => useChatStore(s => s.loading);
export const useErrorSelector = () => useChatStore(s => s.error);
