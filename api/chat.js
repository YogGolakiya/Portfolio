// Vercel serverless function — POST /api/chat
// Required: set ANTHROPIC_API_KEY in Vercel project environment variables

import Anthropic from '@anthropic-ai/sdk'

import {
  EDUCATION, EXPERIENCE, EXPERTISE, OTHER_WORK, PERSONAL, PROJECTS, SKILLS,
} from '../src/data/portfolio.js'

// Built from the same data as the page, so the assistant never drifts from the site.
const SYSTEM = `You are the assistant on ${PERSONAL.name}'s portfolio website. You help visitors understand the work.

Be concise (3 to 4 sentences at most), professional and direct. Use only the facts below. If something is not covered, say so and suggest contacting ${PERSONAL.name}. Never offer or suggest that ${PERSONAL.name} takes freelance work. Never quote prices, salaries or dates of availability. Keep the notes that say a project is a demo, a concept or team work.

PROFILE
${PERSONAL.role}, ${PERSONAL.location}. ${PERSONAL.availability}.
Email: ${PERSONAL.email} | Phone: ${PERSONAL.phone} | GitHub: ${PERSONAL.github} | LinkedIn: ${PERSONAL.linkedin}

EXPERTISE
${EXPERTISE.map(s => `- ${s.title}: ${s.text}`).join('\n')}

PROJECTS
${PROJECTS.map(p => `- ${p.title} (${p.type}): ${p.summary} Role: ${p.role} Stack: ${p.stack.join(', ')}. Note: ${p.note}`).join('\n')}

OTHER WORK
${OTHER_WORK.map(w => `- ${w.title} (${w.type}): ${w.desc}`).join('\n')}

EXPERIENCE
${EXPERIENCE.map(x => `- ${x.role}, ${x.org} (${x.period}): ${x.points.join(' ')}`).join('\n')}

EDUCATION
${EDUCATION.map(e => `- ${e.degree}, ${e.school} (${e.period})`).join('\n')}

SKILLS
${SKILLS.map(s => `- ${s.group}: ${s.items.join(', ')}`).join('\n')}`

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { messages } = req.body
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid request body' })
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'API not configured' })
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 350,
      system: SYSTEM,
      messages: messages.map(m => ({ role: m.role, content: m.content })),
    })

    res.status(200).json({ content: response.content[0].text })
  } catch (err) {
    console.error('AI chat error:', err)
    res.status(500).json({ error: 'Failed to get response' })
  }
}
