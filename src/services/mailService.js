require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const nodemailer = require('nodemailer');

const mailLogDir = path.resolve(process.env.MAIL_LOG_DIR || path.join(__dirname, '..', '..', 'logs'));

class MailService {
  constructor() {
    this.from = process.env.MAIL_FROM || 'Online Store <no-reply@online-store.local>';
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

  async sendMail(to, subject, text, html) {
    const message = { to, subject, text, html, date: new Date().toISOString() };

    if (this.transporter) {
      await this.transporter.sendMail({ from: this.from, to, subject, text, html });
      console.log(`[mail] Письмо отправлено: ${to} — ${subject}`);
      return message;
    }

    // Development fallback: no SMTP server is configured.
    // The letter is written to logs/mail.log and printed to the console.
    fs.mkdirSync(mailLogDir, { recursive: true });
    fs.appendFileSync(path.join(mailLogDir, 'mail.log'), `${JSON.stringify(message)}\n`, 'utf8');
    console.log(`[mail:dev] ${to} — ${subject}\n${text}`);
    return message;
  }

  async sendActivationLink(email, link) {
    return this.sendMail(
      email,
      'Активация аккаунта в Online Store',
      `Здравствуйте!\n\nДля активации аккаунта перейдите по ссылке:\n${link}\n\nЕсли вы не регистрировались, просто проигнорируйте это письмо.`,
      `<p>Здравствуйте!</p><p>Для активации аккаунта перейдите по ссылке: <a href="${link}">${link}</a></p>`
    );
  }

  async sendPasswordRecoveryLink(email, link) {
    return this.sendMail(
      email,
      'Восстановление пароля в Online Store',
      `Здравствуйте!\n\nДля смены пароля перейдите по ссылке (действует 1 час):\n${link}\n\nЕсли вы не запрашивали восстановление, просто проигнорируйте это письмо.`,
      `<p>Здравствуйте!</p><p>Для смены пароля перейдите по ссылке (действует 1 час): <a href="${link}">${link}</a></p>`
    );
  }
}

module.exports = new MailService();

