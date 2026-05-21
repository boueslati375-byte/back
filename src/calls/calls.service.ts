import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Call, CallStatus } from './entities/call.entity';
import { InitiateCallDto } from './dto/initiate-call.dto';

@Injectable()
export class CallsService {
  constructor(@InjectRepository(Call) private callRepo: Repository<Call>) {}

  async initiateCall(callerId: string, dto: InitiateCallDto): Promise<Call> {
    const call = this.callRepo.create({
      callerId,
      calleeId: dto.calleeId,
      callType: dto.callType,
      conversationId: dto.conversationId,
      status: CallStatus.INITIATED,
    });
    return this.callRepo.save(call);
  }

  async acceptCall(callId: string, userId: string): Promise<Call> {
    const call = await this.findAndAssert(callId, userId, 'callee');
    if (call.status !== CallStatus.INITIATED && call.status !== CallStatus.RINGING) {
      throw new ForbiddenException('Call cannot be accepted in its current state');
    }
    call.status = CallStatus.ACTIVE;
    call.startedAt = new Date();
    return this.callRepo.save(call);
  }

  async rejectCall(callId: string, userId: string): Promise<Call> {
    const call = await this.findAndAssert(callId, userId, 'callee');
    call.status = CallStatus.REJECTED;
    call.endedAt = new Date();
    return this.callRepo.save(call);
  }

  async endCall(callId: string, userId: string): Promise<Call> {
    const call = await this.callRepo.findOne({ where: { id: callId } });
    if (!call) throw new NotFoundException('Call not found');
    if (call.callerId !== userId && call.calleeId !== userId) throw new ForbiddenException();

    call.endedAt = new Date();
    call.durationSeconds = call.startedAt
      ? Math.floor((call.endedAt.getTime() - call.startedAt.getTime()) / 1000)
      : 0;
    call.status = call.status === CallStatus.ACTIVE ? CallStatus.ENDED : CallStatus.MISSED;
    return this.callRepo.save(call);
  }

  async getHistory(userId: string): Promise<Call[]> {
    return this.callRepo
      .createQueryBuilder('c')
      .where('c.callerId = :userId OR c.calleeId = :userId', { userId })
      .orderBy('c.createdAt', 'DESC')
      .take(50)
      .getMany();
  }

  async updateStatus(callId: string, status: CallStatus): Promise<void> {
    await this.callRepo.update(callId, { status });
  }

  private async findAndAssert(callId: string, userId: string, role: 'caller' | 'callee'): Promise<Call> {
    const call = await this.callRepo.findOne({ where: { id: callId } });
    if (!call) throw new NotFoundException('Call not found');
    if (role === 'callee' && call.calleeId !== userId) throw new ForbiddenException();
    if (role === 'caller' && call.callerId !== userId) throw new ForbiddenException();
    return call;
  }
}
