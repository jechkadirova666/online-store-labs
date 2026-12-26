import 'dotenv/config';

import fs from 'node:fs';
import path from 'node:path';
import nodemailer, { Transporter } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  date: string;
}

class MailService {
  private readonly from: string;
  private readonly transporter: Transporter | null;
  private readonly logDir: string;

  constructor() {
    this.from = process.env.MAIL_FROM || 'Online Store <no-reply@online-store.local>';
    this.logDir = path.resolve(
      process.env.MAIL_LOG_DIR || path.join(__dirname, '..', '..', 'logs')
    );
    this.transporter = null;

    if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD || '' }
          : undefined
      });
    }
  }

  private async sendMail(
    to: string,
    subject: string,
    text: string,
    html: string
  ): Promise<MailMessage> {
    const message: MailMessage = { to, subject, text, html, date: new Date().toISOString() };

    if (this.transporter) {
      await this.transporter.sendMail({ from: this.from, to, subject, text, html });
      console.log(`[mail] Письмо отправлено: ${to} — ${subject}`);
      return message;
    }

    // Development fallback: no SMTP server is configured.
    // The letter is written to logs/mail.log and printed to the console.
    fs.mkdirSync(this.logDir, { recursive: true });
    fs.appendFileSync(path.join(this.logDir, 'mail.log'), `${JSON.stringify(message)}\n`, 'utf8');
    console.log(`[mail:dev] ${to} — ${subject}\n${text}`);
    return message;
  }

  public async sendActivationLink(email: string, link: string): Promise<MailMessage> {
    return this.sendMail(
      email,
      'Активация аккаунта в Online Store',
      `Здравствуйте!\n\nДля активации аккаунта перейдите по ссылке:\n${link}\n\nЕсли вы не регистрировались, просто проигнорируйте это письмо.`,
      `<p>Здравствуйте!</p><p>Для активации аккаунта перейдите по ссылке: <a href="${link}">${link}</a></p>`
    );
  }

  public async sendPasswordRecoveryLink(email: string, link: string): Promise<MailMessage> {
    return this.sendMail(
      email,
      'Восстановление пароля в Online Store',
      `Здравствуйте!\n\nДля смены пароля перейдите по ссылке (действует 1 час):\n${link}\n\nЕсли вы не запрашивали восстановление, просто проигнорируйте это письмо.`,
      `<p>Здравствуйте!</p><p>Для смены пароля перейдите по ссылке (действует 1 час): <a href="${link}">${link}</a></p>`
    );
  }
}

export default new MailService();

