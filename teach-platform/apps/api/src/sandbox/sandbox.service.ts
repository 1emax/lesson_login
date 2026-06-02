import { Injectable, BadRequestException } from '@nestjs/common';
import { spawn } from 'child_process';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { v4 as uuidv4 } from 'uuid';

export type SandboxLanguage = 'javascript' | 'python';

export interface SandboxResult {
  stdout: string;
  stderr: string;
  success: boolean;
  timedOut: boolean;
  language: SandboxLanguage;
}

@Injectable()
export class SandboxService {
  async runCode(code: string, language?: SandboxLanguage): Promise<SandboxResult> {
    if (!code) {
      throw new BadRequestException('Code is required');
    }

    const resolvedLanguage = language || this.inferLanguage(code);
    const extension = resolvedLanguage === 'javascript' ? 'js' : 'py';
    const command = resolvedLanguage === 'javascript' ? 'node' : 'python3';

    const filename = join(tmpdir(), `${uuidv4()}.${extension}`);
    await writeFile(filename, code, 'utf8');

    return new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const child = spawn(command, [filename], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
          PATH: process.env.PATH || '',
          NODE_OPTIONS: '',
          PYTHONSAFEPATH: '1',
        },
      });

      const timeout = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
      }, 3000);

      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
      });

      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      child.on('error', (error) => {
        stderr += error.message;
      });

      child.on('close', async (code) => {
        clearTimeout(timeout);
        try {
          await unlink(filename);
        } catch (error) {
          console.error(`Failed to delete temp file ${filename}`, error);
        }

        resolve({
          stdout: stdout.trim(),
          stderr: timedOut ? 'Execution timed out after 3 seconds' : stderr.trim(),
          success: !timedOut && code === 0,
          timedOut,
          language: resolvedLanguage,
        });
      });
    });
  }

  private inferLanguage(code: string): SandboxLanguage {
    const jsSignals = ['const ', 'let ', 'var ', 'console.log', 'function ', '=>', 'document.'];
    return jsSignals.some((signal) => code.includes(signal)) ? 'javascript' : 'python';
  }
}
