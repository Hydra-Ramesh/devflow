import * as chatService from '../services/chat.service.js';

export const getConversations = async (req, res, next) => {
  try {
    const conversations = await chatService.getConversations(req.user.id);
    res.json({ conversations });
  } catch (error) {
    next(error);
  }
};

export const startConversation = async (req, res, next) => {
  try {
    const { receiverId } = req.body;
    if (!receiverId) {
      return res.status(400).json({ error: 'Receiver ID is required' });
    }
    const conversation = await chatService.startConversation(req.user.id, receiverId);
    res.status(201).json({ conversation });
  } catch (error) {
    next(error);
  }
};

export const updateConversationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['ACCEPTED', 'BLOCKED_BY_USER1', 'BLOCKED_BY_USER2'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    // We can infer block status based on who is making the request
    let actualStatus = status;
    if (status === 'BLOCKED_BY_USER1' || status === 'BLOCKED_BY_USER2') {
      const conv = await chatService.getConversations(req.user.id).then(arr => arr.find(c => c.id === id));
      if (conv) {
        actualStatus = conv.user1Id === req.user.id ? 'BLOCKED_BY_USER1' : 'BLOCKED_BY_USER2';
      }
    }

    const conversation = await chatService.updateConversationStatus(req.user.id, id, actualStatus);
    res.json({ conversation });
  } catch (error) {
    next(error);
  }
};

export const deleteConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    await chatService.deleteConversation(req.user.id, id);
    res.json({ message: 'Conversation deleted' });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const skip = parseInt(req.query.skip) || 0;
    const take = parseInt(req.query.take) || 50;
    
    const messages = await chatService.getMessages(req.user.id, id, skip, take);
    res.json({ messages });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content, mediaUrl } = req.body;
    
    if (!content && !mediaUrl) {
      return res.status(400).json({ error: 'Message content or media is required' });
    }

    const message = await chatService.sendMessage(req.user.id, id, content, mediaUrl);
    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
};

export const deleteMessage = async (req, res, next) => {
  try {
    const { id, messageId } = req.params;
    const { type } = req.query; // 'ME' or 'EVERYONE'
    
    await chatService.deleteMessage(req.user.id, id, messageId, type || 'ME');
    res.json({ message: 'Message deleted' });
  } catch (error) {
    next(error);
  }
};

export const updateMessageStatus = async (req, res, next) => {
  try {
    const { id, messageId } = req.params;
    const { status } = req.body;
    
    if (!['DELIVERED', 'READ'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const message = await chatService.updateMessageStatus(req.user.id, id, messageId, status);
    res.json({ message });
  } catch (error) {
    next(error);
  }
};

export const clearChatHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    await chatService.clearChatHistory(req.user.id, id);
    res.json({ message: 'Chat history cleared' });
  } catch (error) {
    next(error);
  }
};
