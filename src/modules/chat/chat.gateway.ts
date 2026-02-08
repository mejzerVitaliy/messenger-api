import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { TokenPayload } from '../token/token.service';
import { ChatService } from './chat.service';

interface AuthenticatedSocket extends Socket {
  data: { userId: string };
}

@WebSocketGateway({
  cors: { origin: '*' },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = this.extractToken(client);
      const payload = await this.jwtService.verifyAsync<TokenPayload>(token, {
        secret: this.configService.getOrThrow('JWT_SECRET'),
      });

      client.data.userId = payload.sub;

      const chats = await this.chatService.getChats(payload.sub);
      for (const chat of chats) {
        void client.join(chat.id);
      }
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect() {}

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string; text: string },
  ) {
    const message = await this.chatService.createMessage(
      client.data.userId,
      data.chatId,
      data.text,
    );

    this.server.to(data.chatId).emit('new_message', message);
  }

  @SubscribeMessage('edit_message')
  async handleEditMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { messageId: string; text: string },
  ) {
    const message = await this.chatService.editMessage(
      client.data.userId,
      data.messageId,
      data.text,
    );

    this.server.to(message.chatId).emit('message_edited', message);
  }

  @SubscribeMessage('delete_message')
  async handleDeleteMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { messageId: string },
  ) {
    const message = await this.chatService.deleteMessage(
      client.data.userId,
      data.messageId,
    );

    this.server.to(message.chatId).emit('message_deleted', {
      messageId: message.id,
      chatId: message.chatId,
    });
  }

  @SubscribeMessage('join_chat')
  handleJoinChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    void client.join(data.chatId);
  }

  @SubscribeMessage('get_messages')
  async handleGetMessages(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string; cursor?: string; limit?: number },
  ) {
    const messages = await this.chatService.getMessages(
      data.chatId,
      data.cursor,
      data.limit,
    );

    client.emit('messages', { chatId: data.chatId, messages });
  }

  private extractToken(client: Socket): string {
    const token: string | undefined =
      (client.handshake.auth?.token as string) ||
      client.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      throw new Error('No token provided');
    }

    return token;
  }
}
