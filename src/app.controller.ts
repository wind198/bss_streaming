import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

@Controller()
export class AppController {
  @Get('search')
  async getStream(@Res() res: Response, @Query('q') search: string) {
    if (!search) {
      res.status(400).json({ message: 'Missing ?q= parameter' });
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    const assetsDir = path.join(process.cwd(), 'assets');
    const files = fs.readdirSync(assetsDir);

    let wordCount = 0;
    let fileIndex = 0;

    let interval: NodeJS.Timeout;
    await new Promise((resolve, reject) => {
      interval = setInterval(() => {
        // If all files processed → end stream
        if (fileIndex >= files.length) {
          if (interval) {
            clearInterval(interval);
          }
          res.write(JSON.stringify({ done: true, total: wordCount }) + '\n');
          res.end();
          resolve(true);
          return;
        }

        console.log('Processing file:', fileIndex, files[fileIndex]);
        // Process one file per tick (adjust if you want multiple files per interval)

        const filePath = path.join(assetsDir, files[fileIndex]);
        fileIndex++;

        try {
          const fileContent = fs.readFileSync(filePath, 'utf8');
          const words = fileContent.split(',');
          const count = words.filter((w) => w.trim() === search).length;
          wordCount += count;

          res.write(JSON.stringify({ soFar: wordCount }) + '\n');
          // @ts-expect-error flush for compatibility
          if (res.flush) res.flush();
        } catch (err) {
          console.error('Error reading file:', err);
          reject(err as Error);
        }
      }, 1000);
    });
  }
}
