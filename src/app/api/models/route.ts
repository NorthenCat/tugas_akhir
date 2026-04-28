import { NextResponse } from 'next/server'
import { getAvailableModels } from '@/lib/ai'

export async function GET() {
  try {
    const models = await getAvailableModels()
    return NextResponse.json({ success: true, data: models })
  } catch (error) {
    console.error('Error fetching models:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch models' },
      { status: 500 }
    )
  }
}