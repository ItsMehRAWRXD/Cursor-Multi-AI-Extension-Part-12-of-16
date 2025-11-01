import * as vscode from 'vscode';
import axios from 'axios';
import * as puppeteer from 'puppeteer';

interface WebAuthSession {
    accessToken: string;
    expiresAt: number;
}

export class ChatGPTWebAuth {
    private session: WebAuthSession | null = null;
    private readonly SESSION_KEY = 'chatgpt-web-session';

    constructor(private context: vscode.ExtensionContext) {
        this.loadSession();
    }

    private loadSession(): void {
        const saved = this.context.globalState.get<WebAuthSession>(this.SESSION_KEY);
        if (saved && saved.expiresAt > Date.now()) {
            this.session = saved;
        }
    }

    private async saveSession(session: WebAuthSession): Promise<void> {
        this.session = session;
        await this.context.globalState.update(this.SESSION_KEY, session);
    }

    public async login(): Promise<boolean> {
        try {
            const browser = await puppeteer.launch({
                headless: false,
                defaultViewport: null,
                args: ['--start-maximized']
            });

            const page = await browser.newPage();
            await page.goto('https://chat.openai.com/auth/login');

            await vscode.window.showInformationMessage(
                'Please login to ChatGPT in the browser window. The extension will detect when you\'re logged in.',
                'OK'
            );

            let accessToken: string | null = null;

            page.on('response', async (response) => {
                const url = response.url();
                if (url.includes('chat.openai.com') && response.status() === 200) {
                    try {
                        const cookies = await page.cookies();
                        const sessionCookie = cookies.find(c => c.name === '__Secure-next-auth.session-token');
                        if (sessionCookie) {
                            accessToken = sessionCookie.value;
                        }
                    } catch (e) {
                        // Ignore
                    }
                }
            });

            await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 300000 });

            if (!accessToken) {
                const cookies = await page.cookies();
                const sessionCookie = cookies.find(c => c.name === '__Secure-next-auth.session-token');
                if (sessionCookie) {
                    accessToken = sessionCookie.value;
                }
            }

            await browser.close();

            if (accessToken) {
                await this.saveSession({
                    accessToken,
                    expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000) // 30 days
                });
                await vscode.window.showInformationMessage('Successfully logged in to ChatGPT!');
                return true;
            } else {
                await vscode.window.showErrorMessage('Failed to capture login session. Please try again.');
                return false;
            }
        } catch (error: any) {
            await vscode.window.showErrorMessage(`Login failed: ${error.message}`);
            return false;
        }
    }

    public async sendMessage(prompt: string): Promise<string> {
        if (!this.session || this.session.expiresAt < Date.now()) {
            const shouldLogin = await vscode.window.showWarningMessage(
                'Not logged in to ChatGPT. Would you like to login?',
                'Login',
                'Cancel'
            );
            if (shouldLogin === 'Login') {
                const success = await this.login();
                if (!success) {
                    throw new Error('Login required');
                }
            } else {
                throw new Error('Login required');
            }
        }

        try {
            const response = await axios.post(
                'https://chat.openai.com/backend-api/conversation',
                {
                    action: 'next',
                    messages: [{
                        id: this.generateUUID(),
                        author: { role: 'user' },
                        content: { content_type: 'text', parts: [prompt] }
                    }],
                    model: 'text-davinci-002-render-sha',
                    parent_message_id: this.generateUUID()
                },
                {
                    headers: {
                        'Authorization': `Bearer ${this.session!.accessToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const lines = response.data.split('\n').filter((line: string) => line.trim());
            const lastLine = lines[lines.length - 1];
            if (lastLine.startsWith('data: ')) {
                const data = JSON.parse(lastLine.substring(6));
                return data.message?.content?.parts?.[0] || 'No response';
            }

            return 'No response';
        } catch (error: any) {
            if (error.response?.status === 401 && this.session) {
                this.session = null;
                await this.context.globalState.update(this.SESSION_KEY, undefined);
                throw new Error('Session expired. Please login again.');
            }
            throw error;
        }
    }

    public async logout(): Promise<void> {
        this.session = null;
        await this.context.globalState.update(this.SESSION_KEY, undefined);
        await vscode.window.showInformationMessage('Logged out from ChatGPT');
    }

    public isLoggedIn(): boolean {
        return this.session !== null && this.session.expiresAt > Date.now();
    }

    private generateUUID(): string {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
}
