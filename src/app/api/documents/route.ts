import { NextRequest, NextResponse } from 'next/server';
import { getDocuments, createDocument, getDocument, deleteDocument } from '@/lib/db/service';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId') || undefined;
    const documents = await getDocuments(conversationId);
    return NextResponse.json(documents);
  } catch (error) {
    console.error('Failed to get documents:', error);
    return NextResponse.json({ error: 'Failed to get documents' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'text/plain',
      'text/markdown',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
    }

    // Extract text content
    let content = '';
    const buffer = Buffer.from(await file.arrayBuffer());

    try {
      if (file.type === 'application/pdf') {
        const pdfData = await pdfParse(buffer);
        content = pdfData.text;
      } else if (file.type === 'application/msword' ||
                 file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const result = await mammoth.extractRawText({ buffer });
        content = result.value;
      } else {
        content = buffer.toString('utf-8');
      }
    } catch (extractError) {
      console.error('Text extraction failed:', extractError);
      content = '[Text extraction failed]';
    }

    const document = await createDocument({
      name: file.name,
      type: file.type,
      size: file.size,
      content,
    });

    return NextResponse.json(document);
  } catch (error) {
    console.error('Failed to upload document:', error);
    return NextResponse.json({ error: 'Failed to upload document' }, { status: 500 });
  }
}