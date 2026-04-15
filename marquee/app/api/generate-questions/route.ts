import { NextRequest, NextResponse } from 'next/server'

const FLASK_API_URL =
  process.env.NEXT_PUBLIC_FLASK_API_URL || 'http://localhost:5000'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const response = await fetch(`${FLASK_API_URL}/api/generate-questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: body.role,
        experience_level: body.experience_level || 'mid',
        resume_text: body.resume_text || '',
      }),
    })

    let data
    try {
      data = await response.json()
    } catch (parseError) {
      const text = await response.text()
      console.error('Failed to parse Flask response:', text)
      return NextResponse.json(
        { error: `Flask server error: ${text.substring(0, 200)}` },
        { status: response.status || 500 }
      )
    }

    if (!response.ok) {
      console.error('Flask API error:', data)
      return NextResponse.json(
        {
          error:
            data.error || `Failed to generate questions (${response.status})`,
        },
        { status: response.status }
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error('Error in generate-questions route:', error)
    const errorMessage =
      error instanceof Error ? error.message : 'Internal server error'

    // Check if it's a connection error
    if (
      errorMessage.includes('fetch') ||
      errorMessage.includes('ECONNREFUSED')
    ) {
      return NextResponse.json(
        {
          error:
            'Cannot connect to Flask backend. Please ensure Flask server is running on port 5000.',
        },
        { status: 503 }
      )
    }

    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
