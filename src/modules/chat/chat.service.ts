import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';

const messageInclude = {
  author: { select: { id: true, email: true, username: true } },
  attachments: true,
};

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async getChats(userId: string) {
    return this.prisma.chat.findMany({
      where: { members: { some: { id: userId } } },
      include: {
        members: { select: { id: true, email: true, username: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { attachments: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createChat(userId: string, dto: CreateChatDto) {
    const participant = await this.prisma.user.findUnique({
      where: { id: dto.participantId },
    });

    if (!participant) {
      throw new NotFoundException('User not found');
    }

    const existingChat = await this.prisma.chat.findFirst({
      where: {
        AND: [
          { members: { some: { id: userId } } },
          { members: { some: { id: dto.participantId } } },
        ],
      },
    });

    if (existingChat) {
      throw new ConflictException('Chat already exists');
    }

    return this.prisma.chat.create({
      data: {
        members: { connect: [{ id: userId }, { id: dto.participantId }] },
      },
      include: {
        members: { select: { id: true, email: true, username: true } },
      },
    });
  }

  async getChatById(chatId: string) {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        members: { select: { id: true, email: true, username: true } },
      },
    });

    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    return chat;
  }

  async getMessages(chatId: string, cursor?: string, limit = 50) {
    return this.prisma.message.findMany({
      where: { chatId },
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: messageInclude,
    });
  }

  async createMessage(userId: string, chatId: string, text: string) {
    const message = await this.prisma.message.create({
      data: { text, authorId: userId, chatId },
      include: messageInclude,
    });

    await this.prisma.chat.update({
      where: { id: chatId },
      data: { updatedAt: new Date() },
    });

    return message;
  }

  async createMessageWithAttachments(
    userId: string,
    chatId: string,
    text: string,
    files: Express.Multer.File[],
  ) {
    const message = await this.prisma.message.create({
      data: {
        text,
        authorId: userId,
        chatId,
        attachments: {
          create: files.map((file) => ({
            originalName: file.originalname,
            fileName: file.filename,
            mimeType: file.mimetype,
            size: file.size,
          })),
        },
      },
      include: messageInclude,
    });

    await this.prisma.chat.update({
      where: { id: chatId },
      data: { updatedAt: new Date() },
    });

    return message;
  }

  async editMessage(userId: string, messageId: string, text: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (message.authorId !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    return this.prisma.message.update({
      where: { id: messageId },
      data: { text },
      include: messageInclude,
    });
  }

  async deleteMessage(userId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (message.authorId !== userId) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    return this.prisma.message.delete({
      where: { id: messageId },
    });
  }
}
