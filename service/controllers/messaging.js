import {
  getChatByIdQuery,
  addMessageToChatQuery,
  updateClientSocketByChatIdQuery,
  updateProviderSocketByChatIdQuery,
  updateChatHasReadQuery,
  getAllChatDataQuery,
} from "#queries/messaging";

import { chatNotFound, userNotAuthorized } from "#utils/errors";

export const getChatById = async ({
  country,
  language,
  chatId,
  limit,
  before,
}) => {
  return await getChatByIdQuery({ poolCountry: country, chatId })
    .then((res) => {
      if (res.rowCount === 0) {
        return chatNotFound(language);
      }

      const chat = res.rows[0];

      if (limit == null) {
        return chat;
      }

      const allMessages = Array.isArray(chat.messages)
        ? chat.messages.filter((message) => message != null)
        : [];
      const endIndex =
        before != null && !Number.isNaN(Number(before))
          ? Math.min(Number(before), allMessages.length)
          : allMessages.length;
      const startIndex = Math.max(0, endIndex - Number(limit));

      return {
        ...chat,
        messages: allMessages.slice(startIndex, endIndex),
        hasMore: startIndex > 0,
        nextCursor: startIndex > 0 ? startIndex : null,
      };
    })
    .catch((err) => {
      throw err;
    });
};

export const addMessageToChat = async ({
  country,
  language,
  chatId,
  message,
  userType,
}) => {
  // A new text message means the other participant has not read the latest content yet
  const clearReadFor =
    message?.type === "text"
      ? userType === "client"
        ? "provider"
        : userType === "provider"
          ? "client"
          : null
      : null;

  return await addMessageToChatQuery({
    poolCountry: country,
    chatId,
    message,
    clearReadFor,
  })
    .then((res) => {
      if (res.rowCount === 0) {
        return chatNotFound(language);
      } else {
        return res.rows[0];
      }
    })
    .catch((err) => {
      throw err;
    });
};

export const getClientSocketByChatId = async ({
  country,
  language,
  chatId,
}) => {
  return await getChatByIdQuery({ poolCountry: country, chatId })
    .then((res) => {
      if (res.rowCount === 0) {
        return chatNotFound(language);
      } else {
        const { client_socket_id } = res.rows[0];
        return { client_socket_id };
      }
    })
    .catch((err) => {
      throw err;
    });
};

export const updateClientSocketByChatId = async ({
  country,
  language,
  chatId,
  socketId,
}) => {
  return await updateClientSocketByChatIdQuery({
    poolCountry: country,
    chatId,
    socketId,
  })
    .then((res) => {
      if (res.rowCount === 0) {
        return chatNotFound(language);
      } else {
        return res.rows[0];
      }
    })
    .catch((err) => {
      throw err;
    });
};

export const getProviderSocketByChatId = async ({
  country,
  language,
  chatId,
}) => {
  return await getChatByIdQuery({ poolCountry: country, chatId })
    .then((res) => {
      if (res.rowCount === 0) {
        return chatNotFound(language);
      } else {
        const { provider_socket_id } = res.rows[0];
        return { provider_socket_id };
      }
    })
    .catch((err) => {
      throw err;
    });
};

export const updateProviderSocketByChatId = async ({
  country,
  language,
  chatId,
  socketId,
}) => {
  return await updateProviderSocketByChatIdQuery({
    poolCountry: country,
    chatId,
    socketId,
  })
    .then((res) => {
      if (res.rowCount === 0) {
        return chatNotFound(language);
      } else {
        return res.rows[0];
      }
    })
    .catch((err) => {
      throw err;
    });
};

export const updateChatHasRead = async ({ country, language, chatId, user }) => {
  const chatResult = await getChatByIdQuery({ poolCountry: country, chatId });
  if (chatResult.rowCount === 0) {
    return chatNotFound(language);
  }

  const chat = chatResult.rows[0];
  const isClient = user.type === "client";
  const isProvider = user.type === "provider";
  const isAuthorizedClient =
    isClient && user.client_detail_id === chat.client_detail_id;
  const isAuthorizedProvider =
    isProvider && user.provider_detail_id === chat.provider_detail_id;

  if (!isAuthorizedClient && !isAuthorizedProvider) {
    throw userNotAuthorized(language);
  }

  return await updateChatHasReadQuery({
    poolCountry: country,
    chatId,
    userType: isClient ? "client" : "provider",
  })
    .then((res) => {
      if (res.rowCount === 0) {
        return {
          chat_id: chat.chat_id,
          client_has_read: chat.client_has_read,
          provider_has_read: chat.provider_has_read,
        };
      }
      return res.rows[0];
    })
    .catch((err) => {
      throw err;
    });
};

export const getAllChatData = async ({
  country,
  language,
  providerDetailId,
  clientDetailId,
  requesterId,
  requestedBy,
}) => {
  const clientIdMismatch =
    requestedBy === "client" && requesterId !== clientDetailId;
  const providerIdMismatch =
    requestedBy === "provider" && requesterId !== providerDetailId;
  if (clientIdMismatch || providerIdMismatch) {
    throw userNotAuthorized(language);
  }

  return await getAllChatDataQuery({
    poolCountry: country,
    providerDetailId,
    clientDetailId,
  })
    .then((res) => {
      if (res.rowCount === 0) {
        return chatNotFound(language);
      } else {
        const messages = res.rows.map((x) => x.messages).flat();
        const result = res.rows[0];
        result.messages = messages.filter((x) => x !== null);
        return result;
      }
    })
    .catch((err) => {
      throw err;
    });
};
