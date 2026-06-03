import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { LessonsService } from './lessons.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class LessonsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(private lessonsService: LessonsService) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  // Teacher joins a specific group room to receive student status updates
  @SubscribeMessage('joinGroup')
  handleJoinGroup(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { groupId: string }
  ) {
    const room = `group:${payload.groupId}`;
    client.join(room);
    console.log(`Client ${client.id} joined ${room}`);
  }

  // Student emits their current status. We broadcast this to the group room.
  @SubscribeMessage('student:updateStatus')
  async handleStudentStatusUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: {
      groupId: string;
      studentId: string;
      name: string;
      status: 'active' | 'idle' | 'stuck' | 'help_requested';
      partId: string;
      stepIndex: number;
      helpMessage?: string;
      attempts?: number;
    }
  ) {
    try {
      await this.lessonsService.recordStudentStatus({
        groupId: payload.groupId,
        studentId: payload.studentId,
        state: payload.status,
        partId: payload.partId,
        stepIndex: payload.stepIndex,
        helpMessage: payload.helpMessage,
        attempts: payload.attempts
      });
    } catch (error) {
      console.error('Failed to persist student status update', error);
      return;
    }

    // Broadcast to everyone in the group room (mostly the Teacher)
    this.server.to(`group:${payload.groupId}`).emit('group:studentStatus', payload);
  }

  // Teacher joins a specific student's watch room
  @SubscribeMessage('teacher:watchStudent')
  handleWatchStudent(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { studentId: string }
  ) {
    const room = `watch:${payload.studentId}`;
    client.join(room);
    console.log(`Teacher ${client.id} is now watching ${room}`);
  }

  // Teacher emits their cursor coordinates. Broadcast to the specific student.
  @SubscribeMessage('teacher:cursorMove')
  handleCursorMove(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: {
      studentId: string;
      x: number;
      y: number;
      name: string;
    }
  ) {
    // Broadcast directly to the specific student's private room
    // Assuming the student joined their own `watch:{studentId}` room when they logged in
    this.server.to(`watch:${payload.studentId}`).emit('student:cursorMoved', {
      x: payload.x,
      y: payload.y,
      name: payload.name,
    });
  }

  // Student joins their own private watch room to receive teacher cursor events
  @SubscribeMessage('student:joinWatchRoom')
  handleStudentJoinWatchRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { studentId: string }
  ) {
    const room = `watch:${payload.studentId}`;
    client.join(room);
    console.log(`Student ${client.id} joined their watch room: ${room}`);
  }

  // Student emits cursor position coordinates
  @SubscribeMessage('student:cursorMove')
  handleStudentCursorMove(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: {
      studentId: string;
      x: number;
      y: number;
      name: string;
    }
  ) {
    this.server.to(`watch:${payload.studentId}`).emit('student:cursorMoved', {
      x: payload.x,
      y: payload.y,
      name: payload.name,
    });
  }

  // Student emits active workspace state updates
  @SubscribeMessage('student:workspaceUpdate')
  handleStudentWorkspaceUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: {
      studentId: string;
      code: string;
      consoleOutput: string;
      currentStepIndex: number;
      attempts: number;
    }
  ) {
    this.server.to(`watch:${payload.studentId}`).emit('student:workspaceUpdated', payload);
  }

  // Teacher resolves student help request
  @SubscribeMessage('teacher:resolveHelp')
  handleResolveHelp(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { studentId: string }
  ) {
    this.server.to(`watch:${payload.studentId}`).emit('help:resolved', payload);
  }
}
