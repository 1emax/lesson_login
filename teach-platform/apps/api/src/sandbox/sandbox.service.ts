import { Injectable, BadRequestException } from '@nestjs/common';
import { exec } from 'child_process';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class SandboxService {
  async runPython(code: string): Promise<{ stdout: string; stderr: string; success: boolean }> {
    if (!code) {
      throw new BadRequestException('Code is required');
    }

    const isJS = code.includes('const ') || code.includes('let ') || code.includes('var ') || code.includes('console.log') || code.includes('function ') || code.includes('//') || code.includes('{') || code.includes('}');
    const extension = isJS ? 'js' : 'py';
    const execCmd = isJS ? 'node' : 'python3';

    const filename = join(tmpdir(), `${uuidv4()}.${extension}`);
    await writeFile(filename, code, 'utf8');

    return new Promise((resolve) => {
      exec(`${execCmd} ${filename}`, { timeout: 3000 }, async (error, stdout, stderr) => {
        // Clean up
        try {
          await unlink(filename);
        } catch (e) {
          console.error(`Failed to delete temp file ${filename}`, e);
        }

        if (error) {
          resolve({
            stdout: stdout.trim(),
            stderr: stderr.trim() || error.message,
            success: false,
          });
        } else {
          resolve({
            stdout: stdout.trim(),
            stderr: stderr.trim(),
            success: true,
          });
        }
      });
    });
  }
}

