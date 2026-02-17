export declare class MailService {
    private transporter;
    constructor();
    sendResetPassword(email: string, token: string): Promise<void>;
}
