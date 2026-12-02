import { verificationEmailQueue } from '../queues/checkEmail.queue.js';

export interface RegisterUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export class AuthService {
  async registerUser(registrationData: RegisterUserInput) {
    const createdUser = {
      id: 'user-id-placeholder',
      email: registrationData.email,
      firstName: registrationData.firstName,
      lastName: registrationData.lastName,
      isVerified: false,
    };

    const verificationUrl = `http://localhost:3000/api/auth/verify-email?token=sample-token`;

    await verificationEmailQueue.add('send-verification-email', {
      recipientEmail: createdUser.email,
      nom: createdUser.lastName,
      prenom: createdUser.firstName,
      tokenOrCode: verificationUrl,
    });

    return createdUser;
  }
}