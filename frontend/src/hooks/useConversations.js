import { useCallback, useMemo, useState } from 'react';
import { useLocalStorage } from './useLocalStorage.js';
import { buildAutoTitle, createId } from '../utils/dateGroups.js';

const MAX_STORED_CONVERSATIONS = 40;

function createBlankConversation() {
  const now = new Date().toISOString();
  return {
    id: createId('conv'),
    title: 'New Chat',
    customTitle: false,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function useConversations(storagePrefix = 'farmgridai') {
  const [conversations, setConversations] = useLocalStorage(
    `${storagePrefix}:conversations`,
    () => [createBlankConversation()]
  );

  const [activeId, setActiveId] = useLocalStorage(
    `${storagePrefix}:activeConversationId`,
    null
  );

  const [searchQuery, setSearchQuery] = useState('');

  const resolvedActiveId = useMemo(() => {
    if (activeId && conversations.some((c) => c.id === activeId)) {
      return activeId;
    }
    return conversations[0]?.id || null;
  }, [activeId, conversations]);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === resolvedActiveId) || conversations[0],
    [conversations, resolvedActiveId]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nonEmpty = conversations.filter((c) => c.messages.length > 0);
    if (!q) return nonEmpty;

    return nonEmpty.filter((conv) => {
      if ((conv.title || '').toLowerCase().includes(q)) return true;
      return conv.messages.some((m) =>
        (m.content || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, searchQuery]);

  const createNewChat = useCallback(() => {
    const existingBlank = conversations.find((c) => c.messages.length === 0);
    if (existingBlank) {
      setActiveId(existingBlank.id);
      return existingBlank.id;
    }

    const fresh = createBlankConversation();
    setConversations((prev) => [fresh, ...prev].slice(0, MAX_STORED_CONVERSATIONS));
    setActiveId(fresh.id);
    return fresh.id;
  }, [conversations, setActiveId, setConversations]);

  const selectConversation = useCallback(
    (id) => {
      setActiveId(id);
    },
    [setActiveId]
  );

  const renameConversation = useCallback(
    (id, newTitle) => {
      const cleaned = (newTitle || '').trim();
      if (!cleaned) return;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === id
            ? {
                ...conv,
                title: cleaned.slice(0, 80),
                customTitle: true,
              }
            : conv
        )
      );
    },
    [setConversations]
  );

  const deleteConversation = useCallback(
    (id) => {
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (remaining.length === 0) {
          const fresh = createBlankConversation();
          setActiveId(fresh.id);
          return [fresh];
        }
        if (resolvedActiveId === id) {
          setActiveId(remaining[0].id);
        }
        return remaining;
      });
    },
    [resolvedActiveId, setActiveId, setConversations]
  );

  const clearAllConversations = useCallback(() => {
    const fresh = createBlankConversation();
    setConversations([fresh]);
    setActiveId(fresh.id);
  }, [setActiveId, setConversations]);

  const updateConversationMessages = useCallback(
    (conversationId, updater, { firstUserText = null } = {}) => {
      const nowIso = new Date().toISOString();
      setConversations((prev) => {
        const updated = prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          const nextMessages =
            typeof updater === 'function' ? updater(conv.messages) : updater;
          const shouldAutoTitle =
            !conv.customTitle &&
            conv.messages.length === 0 &&
            firstUserText;

          return {
            ...conv,
            title: shouldAutoTitle ? buildAutoTitle(firstUserText) : conv.title,
            updatedAt: nowIso,
            messages: nextMessages,
          };
        });

        // Sort most recently updated chats to the top
        return [...updated].sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        );
      });
    },
    [setConversations]
  );

  const setMessageFeedback = useCallback(
    (conversationId, messageId, feedback) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === messageId
                    ? { ...m, feedback: m.feedback === feedback ? null : feedback }
                    : m
                ),
              }
            : conv
        )
      );
    },
    [setConversations]
  );

  return {
    conversations,
    filteredConversations,
    activeConversation,
    searchQuery,
    setSearchQuery,
    createNewChat,
    selectConversation,
    renameConversation,
    deleteConversation,
    clearAllConversations,
    updateConversationMessages,
    setMessageFeedback,
  };
}

