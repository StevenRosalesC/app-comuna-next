import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PMTILES_PATH = path.join(process.cwd(), 'public', 'maps', 'bambil.pmtiles');

function getFileSize(): number | null {
  try {
    const stat = fs.statSync(PMTILES_PATH);
    return stat.isFile() ? stat.size : null;
  } catch {
    return null;
  }
}

export async function HEAD() {
  const fileSize = getFileSize();
  if (fileSize === null) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(null, {
    status: 200,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(fileSize),
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'public, max-age=86400'
    }
  });
}

export async function GET(request: NextRequest) {
  const fileSize = getFileSize();
  if (fileSize === null) {
    return NextResponse.json({ message: 'Map archive not found' }, { status: 404 });
  }

  const rangeHeader = request.headers.get('range');

  if (rangeHeader) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${fileSize}`
        }
      });
    }

    const start = Number.parseInt(match[1], 10);
    const requestedEnd = match[2] ? Number.parseInt(match[2], 10) : fileSize - 1;
    const end = Math.min(requestedEnd, fileSize - 1);

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          'Content-Range': `bytes */${fileSize}`
        }
      });
    }

    const chunkSize = end - start + 1;
    const nodeStream = fs.createReadStream(PMTILES_PATH, { start, end });
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Content-Length': String(chunkSize),
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'public, max-age=86400'
      }
    });
  }

  const nodeStream = fs.createReadStream(PMTILES_PATH);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;

  return new NextResponse(webStream, {
    status: 200,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(fileSize),
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'public, max-age=86400'
    }
  });
}
