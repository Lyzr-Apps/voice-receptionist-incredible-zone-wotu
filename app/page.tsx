'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent, extractText } from '@/lib/aiAgent'
import { getDocuments, uploadAndTrainDocument, deleteDocuments, validateFile } from '@/lib/ragKnowledgeBase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  FiPhone, FiPhoneOff, FiMic, FiMicOff, FiSend, FiX, FiSearch,
  FiUpload, FiTrash2, FiFile, FiSettings, FiMessageSquare, FiGrid,
  FiList, FiClock, FiUser, FiPhoneCall, FiCalendar, FiChevronDown,
  FiChevronUp, FiCheckCircle, FiAlertCircle, FiInfo, FiActivity,
  FiArrowUp, FiArrowDown, FiMenu, FiBookOpen, FiRefreshCw,
  FiLoader, FiPhoneIncoming
} from 'react-icons/fi'

// ======= CONSTANTS =======
const VOICE_AGENT_ID = '699dfcee4b633293936cf887'
const BUSINESS_MANAGER_AGENT_ID = '699dfcd53b0244b2c2cdedf6'
const RAG_ID = '699dfcaab45a5c2df18f9a61'

const THEME_VARS = {
  '--background': '35 29% 95%',
  '--foreground': '30 22% 14%',
  '--card': '35 29% 92%',
  '--card-foreground': '30 22% 14%',
  '--popover': '35 29% 90%',
  '--popover-foreground': '30 22% 14%',
  '--primary': '27 61% 26%',
  '--primary-foreground': '35 29% 98%',
  '--secondary': '35 20% 88%',
  '--secondary-foreground': '30 22% 18%',
  '--accent': '43 75% 38%',
  '--accent-foreground': '35 29% 98%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 98%',
  '--muted': '35 15% 85%',
  '--muted-foreground': '30 20% 45%',
  '--border': '27 61% 26%',
  '--input': '35 15% 75%',
  '--ring': '27 61% 26%',
  '--radius': '0.5rem',
  '--sidebar-background': '35 25% 90%',
  '--sidebar-foreground': '30 22% 14%',
  '--sidebar-border': '35 20% 85%',
  '--sidebar-primary': '27 61% 26%',
  '--sidebar-primary-foreground': '35 29% 98%',
  '--sidebar-accent': '35 20% 85%',
  '--sidebar-accent-foreground': '30 22% 14%',
} as React.CSSProperties

// ======= MOCK DATA =======
const MOCK_CALLS = [
  { id: '1', callerId: '+1 (555) 234-8901', callerName: 'Sarah Johnson', duration: '3:45', outcome: 'AI Resolved', summary: 'Inquired about business hours and parking availability. AI provided complete information.', timestamp: '2026-02-24 09:15 AM', transcript: [{ speaker: 'AI', text: 'Good morning, thank you for calling Heritage Professional Services. How may I assist you today?' }, { speaker: 'Caller', text: 'Hi, I wanted to check your office hours for tomorrow.' }, { speaker: 'AI', text: 'Our office is open Monday through Friday, 8:00 AM to 6:00 PM. Tomorrow being Tuesday, we will be open during regular hours. Is there anything else I can help with?' }, { speaker: 'Caller', text: 'Is there parking available?' }, { speaker: 'AI', text: 'Yes, we have complimentary parking in the attached garage. Visitor spots are on level 2. Would you like to schedule an appointment?' }, { speaker: 'Caller', text: 'No, that is all. Thank you!' }] },
  { id: '2', callerId: '+1 (555) 876-5432', callerName: 'Michael Chen', duration: '6:12', outcome: 'Appointment Booked', summary: 'Requested an initial consultation. AI checked calendar and booked for Thursday at 2 PM.', timestamp: '2026-02-24 10:30 AM', transcript: [{ speaker: 'AI', text: 'Good morning, Heritage Professional Services. How can I help you?' }, { speaker: 'Caller', text: 'I would like to schedule a consultation with one of your advisors.' }, { speaker: 'AI', text: 'I would be happy to help you schedule that. Let me check our available time slots. I see openings on Thursday at 2:00 PM and Friday at 10:00 AM. Which works better for you?' }, { speaker: 'Caller', text: 'Thursday at 2 works great.' }, { speaker: 'AI', text: 'I have booked your consultation for Thursday, February 26th at 2:00 PM. You will receive a confirmation email. Is there anything else?' }] },
  { id: '3', callerId: '+1 (555) 345-6789', callerName: 'Emily Rodriguez', duration: '2:18', outcome: 'Transferred', summary: 'Complex billing inquiry requiring human assistance. Transferred to accounts department.', timestamp: '2026-02-24 11:05 AM', transcript: [{ speaker: 'AI', text: 'Heritage Professional Services, how may I direct your call?' }, { speaker: 'Caller', text: 'I have a question about an invoice I received. The charges do not match what was discussed.' }, { speaker: 'AI', text: 'I understand you have a billing concern. Let me transfer you to our accounts department for detailed assistance. One moment please.' }] },
  { id: '4', callerId: '+1 (555) 912-3456', callerName: 'David Kim', duration: '4:30', outcome: 'AI Resolved', summary: 'Asked about service pricing and available packages. AI provided detailed information from FAQ.', timestamp: '2026-02-24 01:22 PM', transcript: [{ speaker: 'AI', text: 'Good afternoon, Heritage Professional Services.' }, { speaker: 'Caller', text: 'Can you tell me about your consulting packages?' }, { speaker: 'AI', text: 'We offer three tiers: Essential at $500/month, Professional at $1,200/month, and Enterprise with custom pricing. Each includes different levels of support and advisory hours.' }] },
  { id: '5', callerId: '+1 (555) 654-7890', callerName: 'Lisa Thompson', duration: '5:50', outcome: 'Appointment Booked', summary: 'Follow-up appointment scheduled. AI coordinated with existing client record.', timestamp: '2026-02-24 02:45 PM', transcript: [{ speaker: 'AI', text: 'Heritage Professional Services, how may I assist you?' }, { speaker: 'Caller', text: 'I am an existing client and need to schedule a follow-up meeting.' }, { speaker: 'AI', text: 'Of course! I can see your account. Let me check availability for next week. How does Monday at 11:00 AM sound?' }, { speaker: 'Caller', text: 'Perfect, please book that.' }] },
  { id: '6', callerId: '+1 (555) 111-2222', callerName: 'Robert Garcia', duration: '1:45', outcome: 'AI Resolved', summary: 'Requested directions to the office. AI provided address and transit information.', timestamp: '2026-02-24 03:10 PM', transcript: [] },
  { id: '7', callerId: '+1 (555) 333-4444', callerName: 'Amanda White', duration: '8:20', outcome: 'Transferred', summary: 'Legal compliance question requiring specialist knowledge. Transferred to senior advisor.', timestamp: '2026-02-23 09:45 AM', transcript: [] },
  { id: '8', callerId: '+1 (555) 555-6666', callerName: 'James Park', duration: '3:10', outcome: 'AI Resolved', summary: 'Confirmed appointment details and rescheduled to a later time the same day.', timestamp: '2026-02-23 11:30 AM', transcript: [] },
  { id: '9', callerId: '+1 (555) 777-8888', callerName: 'Nicole Brown', duration: '4:55', outcome: 'Appointment Booked', summary: 'New client intake. Booked initial assessment for next Wednesday.', timestamp: '2026-02-23 02:15 PM', transcript: [] },
  { id: '10', callerId: '+1 (555) 999-0000', callerName: 'Thomas Wilson', duration: '2:30', outcome: 'AI Resolved', summary: 'Inquired about document submission requirements. AI sent checklist via email.', timestamp: '2026-02-23 04:00 PM', transcript: [] },
]

const MOCK_TOP_QUESTIONS = [
  { question: 'What are your business hours?', count: 34 },
  { question: 'How do I schedule a consultation?', count: 28 },
  { question: 'What services do you offer?', count: 22 },
  { question: 'What are your consulting fees?', count: 18 },
  { question: 'Where is your office located?', count: 15 },
]

// ======= HELPERS =======
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getOutcomeBadgeStyle(outcome: string): string {
  switch (outcome) {
    case 'AI Resolved': return 'bg-emerald-100 text-emerald-800 border-emerald-200'
    case 'Transferred': return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'Appointment Booked': return 'bg-blue-100 text-blue-800 border-blue-200'
    default: return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

// ======= ERROR BOUNDARY =======
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ======= STAT CARD =======
function StatCard({ title, value, trend, trendUp, icon }: { title: string; value: string | number; trend: string; trendUp: boolean; icon: React.ReactNode }) {
  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-300">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-muted-foreground text-sm font-medium">{title}</span>
          <div className="p-2 rounded-lg bg-secondary">{icon}</div>
        </div>
        <div className="text-3xl font-bold tracking-tight text-foreground">{value}</div>
        <div className="flex items-center mt-2 text-xs">
          {trendUp ? <FiArrowUp className="w-3 h-3 mr-1 text-emerald-600" /> : <FiArrowDown className="w-3 h-3 mr-1 text-red-500" />}
          <span className={trendUp ? 'text-emerald-600' : 'text-red-500'}>{trend}</span>
          <span className="text-muted-foreground ml-1">vs last week</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ======= VOICE CALL SECTION =======
function VoiceCallSection() {
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'connected' | 'disconnected'>('idle')
  const [callDuration, setCallDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [transcripts, setTranscripts] = useState<Array<{ speaker: string; text: string; timestamp: string }>>([])
  const [error, setError] = useState<string | null>(null)
  const [thinkingText, setThinkingText] = useState<string | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const transcriptEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [transcripts])

  useEffect(() => {
    return () => {
      cleanupAll()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cleanupAudio = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current)
      durationIntervalRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    nextPlayTimeRef.current = 0
  }, [])

  const cleanupAll = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    cleanupAudio()
  }, [cleanupAudio])

  const startCall = async () => {
    setError(null)
    setCallStatus('connecting')
    setTranscripts([])
    setCallDuration(0)
    setThinkingText(null)

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID })
      })

      if (!res.ok) {
        throw new Error(`Session start failed: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate || 24000

      if (!wsUrl) {
        throw new Error('No WebSocket URL received from server')
      }

      const audioContext = new AudioContext({ sampleRate })
      audioContextRef.current = audioContext

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate, channelCount: 1, echoCancellation: true, noiseSuppression: true }
      })
      streamRef.current = stream

      const source = audioContext.createMediaStreamSource(stream)
      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      // Silent gain to avoid echo feedback loop
      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioContext.destination)
      source.connect(processor)
      processor.connect(silentGain)

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setCallStatus('connected')
        const startTime = Date.now()
        durationIntervalRef.current = setInterval(() => {
          setCallDuration(Math.floor((Date.now() - startTime) / 1000))
        }, 1000)
      }

      ws.onclose = () => {
        setCallStatus('disconnected')
        cleanupAudio()
      }

      ws.onerror = () => {
        setError('WebSocket connection error')
        setCallStatus('disconnected')
        cleanupAudio()
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'audio' && msg.audio && audioContextRef.current) {
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) {
              bytes[i] = binaryStr.charCodeAt(i)
            }
            const int16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(int16.length)
            for (let i = 0; i < int16.length; i++) {
              float32[i] = int16[i] / 32768
            }
            const audioBuffer = audioContextRef.current.createBuffer(1, float32.length, sampleRate)
            audioBuffer.getChannelData(0).set(float32)
            const sourceNode = audioContextRef.current.createBufferSource()
            sourceNode.buffer = audioBuffer
            sourceNode.connect(audioContextRef.current.destination)

            // Queue audio chunks sequentially
            const now = audioContextRef.current.currentTime
            const playStart = Math.max(now, nextPlayTimeRef.current)
            sourceNode.start(playStart)
            nextPlayTimeRef.current = playStart + audioBuffer.duration
          } else if (msg.type === 'transcript') {
            const now2 = new Date()
            const timeStr = now2.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            setTranscripts(prev => [...prev, {
              speaker: msg.role === 'user' ? 'You' : 'AI Receptionist',
              text: msg.text || '',
              timestamp: timeStr
            }])
            setThinkingText(null)
          } else if (msg.type === 'thinking') {
            setThinkingText(msg.text || 'Processing...')
          } else if (msg.type === 'clear') {
            setThinkingText(null)
          } else if (msg.type === 'error') {
            setError(msg.message || 'Voice agent error')
          }
        } catch {
          // Ignore non-JSON messages
        }
      }

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return
        const input = e.inputBuffer.getChannelData(0)
        const int16 = new Int16Array(input.length)
        for (let i = 0; i < input.length; i++) {
          const s = Math.max(-1, Math.min(1, input[i]))
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
        }
        const uint8 = new Uint8Array(int16.buffer)
        let binary = ''
        for (let i = 0; i < uint8.length; i++) {
          binary += String.fromCharCode(uint8[i])
        }
        const base64 = btoa(binary)
        wsRef.current.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
      }

    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to start call'
      setError(errorMsg)
      setCallStatus('disconnected')
      cleanupAudio()
    }
  }

  const endCall = () => {
    cleanupAll()
    setCallStatus('disconnected')
  }

  const statusColor = callStatus === 'connected'
    ? 'bg-emerald-500'
    : callStatus === 'connecting'
    ? 'bg-amber-500 animate-pulse'
    : callStatus === 'disconnected'
    ? 'bg-red-400'
    : 'bg-gray-400'

  const statusLabel = callStatus === 'connected'
    ? 'Connected'
    : callStatus === 'connecting'
    ? 'Connecting...'
    : callStatus === 'disconnected'
    ? 'Disconnected'
    : 'Ready'

  return (
    <Card className="shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary">
              <FiPhoneIncoming className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="text-lg">Test Voice Receptionist</CardTitle>
              <CardDescription className="text-xs">Simulate an inbound call to your AI receptionist</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${statusColor}`} />
            <span className="text-xs font-medium text-muted-foreground">{statusLabel}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-center gap-4">
          {callStatus === 'idle' || callStatus === 'disconnected' ? (
            <Button onClick={startCall} className="gap-2 px-8 py-3 text-base rounded-full bg-primary text-primary-foreground hover:opacity-90">
              <FiPhone className="w-5 h-5" /> Start Call
            </Button>
          ) : (
            <>
              <Button onClick={() => setIsMuted(!isMuted)} variant="outline" className="rounded-full p-3 border-primary">
                {isMuted ? <FiMicOff className="w-5 h-5 text-red-500" /> : <FiMic className="w-5 h-5" />}
              </Button>
              <Button onClick={endCall} className="gap-2 px-8 py-3 text-base rounded-full bg-red-500 hover:bg-red-600 text-white">
                <FiPhoneOff className="w-5 h-5" /> End Call
              </Button>
            </>
          )}
        </div>

        {callStatus === 'connected' && (
          <div className="text-center text-sm text-muted-foreground">
            <FiClock className="w-3.5 h-3.5 inline mr-1" />
            Duration: {formatDuration(callDuration)}
          </div>
        )}

        {(transcripts.length > 0 || thinkingText) && (
          <div className="rounded-lg border border-border/30 p-3 max-h-64 overflow-y-auto bg-background">
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Live Transcript</p>
            <div className="space-y-2">
              {transcripts.map((t, i) => (
                <div key={i} className={`flex gap-2 ${t.speaker === 'You' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-2.5 rounded-lg text-sm ${t.speaker === 'You' ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm bg-card text-card-foreground'}`}>
                    <span className="font-semibold text-xs block mb-0.5">{t.speaker}</span>
                    {t.text}
                  </div>
                </div>
              ))}
              {thinkingText && (
                <div className="flex gap-2 justify-start">
                  <div className="p-2.5 rounded-lg text-sm italic text-muted-foreground bg-card">
                    <FiLoader className="w-3 h-3 inline mr-1 animate-spin" />
                    {thinkingText}
                  </div>
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ======= DASHBOARD SCREEN =======
function DashboardScreen({ showSampleData }: { showSampleData: boolean }) {
  const stats = showSampleData
    ? { totalCalls: 47, aiResolved: 31, transferred: 9, appointments: 7 }
    : { totalCalls: 0, aiResolved: 0, transferred: 0, appointments: 0 }
  const recentCalls = showSampleData ? MOCK_CALLS.slice(0, 6) : []
  const topQuestions = showSampleData ? MOCK_TOP_QUESTIONS : []

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Calls Today" value={stats.totalCalls} trend="+12%" trendUp={true} icon={<FiPhone className="w-5 h-5 text-primary" />} />
        <StatCard title="Answered by AI" value={stats.aiResolved} trend="+8%" trendUp={true} icon={<FiCheckCircle className="w-5 h-5" style={{ color: 'hsl(43, 75%, 38%)' }} />} />
        <StatCard title="Transferred to Human" value={stats.transferred} trend="-5%" trendUp={false} icon={<FiPhoneCall className="w-5 h-5 text-primary" />} />
        <StatCard title="Appointments Booked" value={stats.appointments} trend="+15%" trendUp={true} icon={<FiCalendar className="w-5 h-5" style={{ color: 'hsl(43, 75%, 38%)' }} />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recent Calls</CardTitle>
            </CardHeader>
            <CardContent>
              {recentCalls.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <FiPhone className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No calls yet today</p>
                  <p className="text-sm mt-1">Calls will appear here once received</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentCalls.map(call => (
                    <div key={call.id} className="flex items-center justify-between p-3 rounded-lg hover:shadow-sm transition-all bg-background">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-secondary">
                          <FiUser className="w-4 h-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{call.callerName}</p>
                          <p className="text-xs text-muted-foreground">{call.callerId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="text-xs text-muted-foreground hidden sm:block">{call.duration}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${getOutcomeBadgeStyle(call.outcome)}`}>{call.outcome}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <VoiceCallSection />
        </div>

        <div>
          <Card className="shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Top Questions This Week</CardTitle>
            </CardHeader>
            <CardContent>
              {topQuestions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FiInfo className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No data available</p>
                  <p className="text-xs mt-1">Enable sample data to preview</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {topQuestions.map((q, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <span className="text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 bg-primary text-primary-foreground">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm leading-snug">{q.question}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{q.count} times asked</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ======= CALL LOG SCREEN =======
function CallLogScreen({ showSampleData }: { showSampleData: boolean }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [outcomeFilter, setOutcomeFilter] = useState('all')
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  const calls = showSampleData ? MOCK_CALLS : []
  const filtered = calls.filter(c => {
    const matchesSearch = !searchQuery ||
      c.callerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.callerId.includes(searchQuery) ||
      c.summary.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesOutcome = outcomeFilter === 'all' || c.outcome === outcomeFilter
    return matchesSearch && matchesOutcome
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, number, or keyword..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
        </div>
        <Select value={outcomeFilter} onValueChange={setOutcomeFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filter by outcome" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Outcomes</SelectItem>
            <SelectItem value="AI Resolved">AI Resolved</SelectItem>
            <SelectItem value="Transferred">Transferred</SelectItem>
            <SelectItem value="Appointment Booked">Appointment Booked</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card className="shadow-md">
          <CardContent className="py-16 text-center text-muted-foreground">
            <FiList className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No calls found</p>
            <p className="text-sm mt-1">{showSampleData ? 'Try adjusting your search or filters' : 'Enable sample data to see demo call logs'}</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-secondary">
                  <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Date / Time</th>
                  <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Caller</th>
                  <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Duration</th>
                  <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Outcome</th>
                  <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Summary</th>
                  <th className="p-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(call => (
                  <React.Fragment key={call.id}>
                    <tr
                      className="border-b border-border/20 cursor-pointer hover:bg-muted/30 transition-colors"
                      onClick={() => setExpandedRow(expandedRow === call.id ? null : call.id)}
                    >
                      <td className="p-3 text-sm">{call.timestamp}</td>
                      <td className="p-3">
                        <div className="text-sm font-medium">{call.callerName}</div>
                        <div className="text-xs text-muted-foreground">{call.callerId}</div>
                      </td>
                      <td className="p-3 text-sm hidden md:table-cell">{call.duration}</td>
                      <td className="p-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${getOutcomeBadgeStyle(call.outcome)}`}>
                          {call.outcome}
                        </span>
                      </td>
                      <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell max-w-xs truncate">{call.summary}</td>
                      <td className="p-3">
                        {expandedRow === call.id ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
                      </td>
                    </tr>
                    {expandedRow === call.id && (
                      <tr>
                        <td colSpan={6} className="p-0">
                          <div className="p-4 border-b border-border/20 bg-background">
                            <p className="text-sm font-semibold mb-2">Full Summary</p>
                            <p className="text-sm text-muted-foreground mb-4">{call.summary}</p>
                            {Array.isArray(call.transcript) && call.transcript.length > 0 ? (
                              <>
                                <p className="text-sm font-semibold mb-2">Call Transcript</p>
                                <div className="space-y-2 max-h-60 overflow-y-auto">
                                  {call.transcript.map((t, idx) => (
                                    <div key={idx} className="flex gap-3">
                                      <Badge variant="outline" className="flex-shrink-0 text-xs h-6" style={{ borderColor: t.speaker === 'AI' ? 'hsl(27, 61%, 26%)' : 'hsl(43, 75%, 38%)', color: t.speaker === 'AI' ? 'hsl(27, 61%, 26%)' : 'hsl(43, 75%, 38%)' }}>
                                        {t.speaker}
                                      </Badge>
                                      <p className="text-sm">{t.text}</p>
                                    </div>
                                  ))}
                                </div>
                              </>
                            ) : (
                              <p className="text-sm text-muted-foreground italic">Transcript not available for this call</p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}

// ======= FAQ MANAGEMENT SCREEN =======
function FAQManagementScreen() {
  const [documents, setDocuments] = useState<Array<{ fileName: string; fileType?: string; uploadedAt?: string; fileSize?: number; status?: string }>>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const fetchDocs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getDocuments(RAG_ID)
      if (result.success && Array.isArray(result.documents)) {
        setDocuments(result.documents)
      } else {
        setDocuments([])
      }
    } catch {
      setError('Failed to load documents')
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetchDocs() }, [fetchDocs])

  const handleUpload = async (files: FileList | File[]) => {
    setUploading(true)
    setError(null)
    setSuccess(null)
    const fileArr = Array.from(files)
    let successCount = 0
    for (const file of fileArr) {
      const validation = validateFile(file)
      if (!validation.valid) {
        setError(validation.error || 'Invalid file type')
        continue
      }
      const result = await uploadAndTrainDocument(RAG_ID, file)
      if (result.success) {
        successCount++
      } else {
        setError(result.error || 'Upload failed')
      }
    }
    if (successCount > 0) {
      setSuccess(`${successCount} file${successCount > 1 ? 's' : ''} uploaded and training started`)
      await fetchDocs()
    }
    setUploading(false)
  }

  const handleDelete = async (fileName: string) => {
    setError(null)
    setSuccess(null)
    const result = await deleteDocuments(RAG_ID, [fileName])
    if (result.success) {
      setSuccess(`"${fileName}" deleted successfully`)
      setDeleteConfirm(null)
      await fetchDocs()
    } else {
      setError(result.error || 'Delete failed')
    }
  }

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = () => { setIsDragging(false) }
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files.length > 0) handleUpload(e.dataTransfer.files)
  }

  return (
    <div className="space-y-4">
      <Card className="shadow-md">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <FiInfo className="w-5 h-5 flex-shrink-0 mt-0.5 text-primary" />
            <div>
              <p className="text-sm font-medium">Knowledge Base for AI Receptionist</p>
              <p className="text-xs text-muted-foreground mt-1">Upload documents containing your business FAQs, service descriptions, pricing, hours of operation, and other frequently asked information. The AI receptionist will use this content to answer caller questions. Supported formats: PDF, DOCX, TXT.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          <FiAlertCircle className="w-4 h-4 flex-shrink-0" /><span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          <FiCheckCircle className="w-4 h-4 flex-shrink-0" /><span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Uploaded Documents</CardTitle>
              <Button variant="ghost" size="sm" onClick={fetchDocs} disabled={loading} className="gap-1 text-xs">
                <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <FiFile className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-medium">No documents uploaded</p>
                <p className="text-sm mt-1">Upload FAQ documents to train your AI receptionist</p>
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map((doc, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-background">
                    <div className="flex items-center gap-3 min-w-0">
                      <FiFile className="w-5 h-5 flex-shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{doc.fileName}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          {doc.uploadedAt && <span>{doc.uploadedAt}</span>}
                          {doc.fileSize && <span>{(doc.fileSize / 1024).toFixed(1)} KB</span>}
                          {doc.status && <Badge variant="outline" className="text-xs py-0">{doc.status}</Badge>}
                        </div>
                      </div>
                    </div>
                    {deleteConfirm === doc.fileName ? (
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(doc.fileName)} className="text-xs h-7 px-2">Delete</Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleteConfirm(null)} className="text-xs h-7 px-2">Cancel</Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(doc.fileName)} className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 h-auto">
                        <FiTrash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Upload Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer ${isDragging ? 'border-amber-500 bg-amber-50/50' : 'border-input'}`}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.docx,.txt"
                multiple
                onChange={e => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleUpload(e.target.files)
                    e.target.value = ''
                  }
                }}
              />
              {uploading ? (
                <div>
                  <FiLoader className="w-10 h-10 mx-auto mb-3 animate-spin text-primary" />
                  <p className="font-medium text-sm">Uploading and training...</p>
                  <p className="text-xs text-muted-foreground mt-1">This may take a moment</p>
                </div>
              ) : (
                <div>
                  <FiUpload className="w-10 h-10 mx-auto mb-3 text-primary" />
                  <p className="font-medium text-sm">Drag and drop files here</p>
                  <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
                  <p className="text-xs text-muted-foreground mt-3">Supported: PDF, DOCX, TXT</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ======= SETTINGS SCREEN =======
function SettingsScreen() {
  const [greeting, setGreeting] = useState('Good morning, thank you for calling Heritage Professional Services. How may I assist you today?')
  const [transferComplex, setTransferComplex] = useState(true)
  const [transferExplicit, setTransferExplicit] = useState(true)
  const [transferEmergency, setTransferEmergency] = useState(true)
  const [failedThreshold, setFailedThreshold] = useState(3)
  const [calendar, setCalendar] = useState('primary')
  const [businessHours, setBusinessHours] = useState([
    { day: 'Monday', open: '08:00', close: '18:00', enabled: true },
    { day: 'Tuesday', open: '08:00', close: '18:00', enabled: true },
    { day: 'Wednesday', open: '08:00', close: '18:00', enabled: true },
    { day: 'Thursday', open: '08:00', close: '18:00', enabled: true },
    { day: 'Friday', open: '08:00', close: '18:00', enabled: true },
    { day: 'Saturday', open: '09:00', close: '14:00', enabled: false },
    { day: 'Sunday', open: '', close: '', enabled: false },
  ])
  const [savedSections, setSavedSections] = useState<Record<string, boolean>>({})

  const handleSave = (section: string) => {
    setSavedSections(prev => ({ ...prev, [section]: true }))
    const timer = setTimeout(() => setSavedSections(prev => ({ ...prev, [section]: false })), 3000)
    return () => clearTimeout(timer)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Greeting Message</CardTitle>
          <CardDescription className="text-xs">Customize the AI receptionist opening line</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea value={greeting} onChange={e => setGreeting(e.target.value)} rows={3} className="resize-none" />
          <div className="flex items-center gap-3">
            <Button onClick={() => handleSave('greeting')} className="bg-primary text-primary-foreground hover:opacity-90">Save Greeting</Button>
            {savedSections.greeting && <span className="text-sm text-emerald-600 flex items-center gap-1"><FiCheckCircle className="w-4 h-4" /> Saved</span>}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Transfer Rules</CardTitle>
          <CardDescription className="text-xs">Define when calls should be transferred to a human</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Complex Query Detection</Label>
              <p className="text-xs text-muted-foreground">Transfer when the AI cannot resolve the query</p>
            </div>
            <Switch checked={transferComplex} onCheckedChange={setTransferComplex} />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Explicit Request</Label>
              <p className="text-xs text-muted-foreground">Transfer when caller asks to speak to a person</p>
            </div>
            <Switch checked={transferExplicit} onCheckedChange={setTransferExplicit} />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Emergency Detection</Label>
              <p className="text-xs text-muted-foreground">Transfer immediately for emergency situations</p>
            </div>
            <Switch checked={transferEmergency} onCheckedChange={setTransferEmergency} />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Failed Attempts Threshold</Label>
              <p className="text-xs text-muted-foreground">Transfer after N failed resolution attempts</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setFailedThreshold(Math.max(1, failedThreshold - 1))} className="h-8 w-8 p-0">-</Button>
              <span className="text-sm font-medium w-6 text-center">{failedThreshold}</span>
              <Button variant="outline" size="sm" onClick={() => setFailedThreshold(Math.min(10, failedThreshold + 1))} className="h-8 w-8 p-0">+</Button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={() => handleSave('transfer')} className="bg-primary text-primary-foreground hover:opacity-90">Save Transfer Rules</Button>
            {savedSections.transfer && <span className="text-sm text-emerald-600 flex items-center gap-1"><FiCheckCircle className="w-4 h-4" /> Saved</span>}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Calendar Integration</CardTitle>
          <CardDescription className="text-xs">Select which Google Calendar to use for appointment booking</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={calendar} onValueChange={setCalendar}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="primary">Primary Calendar</SelectItem>
              <SelectItem value="appointments">Appointments Calendar</SelectItem>
              <SelectItem value="consultations">Consultations Calendar</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-3">
            <Button onClick={() => handleSave('calendar')} className="bg-primary text-primary-foreground hover:opacity-90">Save Calendar</Button>
            {savedSections.calendar && <span className="text-sm text-emerald-600 flex items-center gap-1"><FiCheckCircle className="w-4 h-4" /> Saved</span>}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Business Hours</CardTitle>
          <CardDescription className="text-xs">Set your office hours so the AI knows when to offer appointments</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {businessHours.map((bh, idx) => (
            <div key={bh.day} className="flex items-center gap-3">
              <div className="w-24 flex items-center gap-2">
                <Switch
                  checked={bh.enabled}
                  onCheckedChange={(checked) => setBusinessHours(prev => prev.map((h, i) => i === idx ? { ...h, enabled: checked } : h))}
                />
                <Label className="text-sm font-medium">{bh.day.slice(0, 3)}</Label>
              </div>
              {bh.enabled ? (
                <div className="flex items-center gap-2 flex-1">
                  <Input
                    type="time"
                    value={bh.open}
                    onChange={e => setBusinessHours(prev => prev.map((h, i) => i === idx ? { ...h, open: e.target.value } : h))}
                    className="w-32 text-sm"
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="time"
                    value={bh.close}
                    onChange={e => setBusinessHours(prev => prev.map((h, i) => i === idx ? { ...h, close: e.target.value } : h))}
                    className="w-32 text-sm"
                  />
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">Closed</span>
              )}
            </div>
          ))}
          <div className="flex items-center gap-3 pt-2">
            <Button onClick={() => handleSave('hours')} className="bg-primary text-primary-foreground hover:opacity-90">Save Hours</Button>
            {savedSections.hours && <span className="text-sm text-emerald-600 flex items-center gap-1"><FiCheckCircle className="w-4 h-4" /> Saved</span>}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ======= CHAT DRAWER =======
function ChatDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'agent'; text: string; actionTaken?: string; details?: string; timestamp: string }>>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setChatError(null)

    const now = new Date()
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setMessages(prev => [...prev, { role: 'user', text: userMsg, timestamp: timeStr }])
    setLoading(true)

    try {
      const result = await callAIAgent(userMsg, BUSINESS_MANAGER_AGENT_ID)
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      if (result.success) {
        const text = result.response?.result?.response ||
          result.response?.result?.text ||
          result.response?.message ||
          extractText(result.response) ||
          'No response received'
        const actionTaken = result.response?.result?.action_taken || ''
        const details = result.response?.result?.details || ''
        setMessages(prev => [...prev, { role: 'agent', text, actionTaken, details, timestamp: replyTime }])
      } else {
        setChatError(result.error || 'Failed to get response')
        setMessages(prev => [...prev, { role: 'agent', text: 'Sorry, I encountered an error. Please try again.', timestamp: replyTime }])
      }
    } catch {
      setChatError('Network error')
    }
    setLoading(false)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-md h-full flex flex-col shadow-2xl bg-background">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border/30 bg-primary">
          <div className="flex items-center gap-3">
            <FiMessageSquare className="w-5 h-5 text-primary-foreground" />
            <div>
              <h3 className="font-semibold text-sm text-primary-foreground">Business Manager</h3>
              <p className="text-xs text-primary-foreground/70">AI assistant for business operations</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-primary-foreground">
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">
              <FiMessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium text-sm">Chat with your Business Manager</p>
              <p className="text-xs mt-1">Ask about call summaries, FAQ suggestions, or business metrics</p>
              <div className="mt-4 space-y-2">
                {['Summarize today\'s call activity', 'What FAQs should I add?', 'Show appointment metrics'].map((suggestion, i) => (
                  <button key={i} onClick={() => { setInput(suggestion) }} className="block w-full text-left text-xs p-2 rounded-lg bg-card hover:bg-secondary transition-colors">
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] p-3 rounded-xl text-sm ${msg.role === 'user' ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm bg-card text-card-foreground'}`}>
                {msg.role === 'agent' ? renderMarkdown(msg.text) : msg.text}
                {msg.role === 'agent' && msg.actionTaken && (
                  <div className="mt-2 pt-2 border-t border-border/30 text-xs">
                    <span className="font-semibold">Action: </span>{msg.actionTaken}
                  </div>
                )}
                {msg.role === 'agent' && msg.details && (
                  <div className="text-xs mt-1 text-muted-foreground">{msg.details}</div>
                )}
                <div className="text-xs mt-1 opacity-60">{msg.timestamp}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="p-3 rounded-xl rounded-bl-sm bg-card">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FiLoader className="w-4 h-4 animate-spin" /> Thinking...
                </div>
              </div>
            </div>
          )}
        </div>

        {chatError && (
          <div className="mx-4 mb-2 flex items-center gap-2 p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            <FiAlertCircle className="w-3.5 h-3.5" />{chatError}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-border/30">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
              placeholder="Ask about calls, FAQs, metrics..."
              className="flex-1"
              disabled={loading}
            />
            <Button onClick={sendMessage} disabled={loading || !input.trim()} className="px-3 bg-primary text-primary-foreground hover:opacity-90">
              <FiSend className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ======= AGENT STATUS =======
function AgentStatusSection({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: VOICE_AGENT_ID, name: 'Voice Receptionist', purpose: 'Handles inbound calls, greets callers, answers FAQs, books appointments', type: 'Voice' },
    { id: BUSINESS_MANAGER_AGENT_ID, name: 'Business Manager', purpose: 'Reviews calls, provides summaries, suggests FAQ updates', type: 'Chat' },
  ]

  return (
    <Card className="shadow-sm border-border/30">
      <CardHeader className="py-3 px-3">
        <CardTitle className="text-xs flex items-center gap-1.5 uppercase tracking-wider text-muted-foreground">
          <FiActivity className="w-3.5 h-3.5 text-primary" /> AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-2">
        {agents.map(agent => (
          <div key={agent.id} className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${activeAgentId === agent.id ? 'bg-secondary' : ''}`}>
            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{agent.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{agent.type}</p>
            </div>
          </div>
        ))}
        <div className="pt-1">
          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
            <FiBookOpen className="w-3 h-3" /> KB: Business FAQs
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

// ======= MAIN PAGE =======
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'calllog' | 'faq' | 'settings'>('dashboard')
  const [showSampleData, setShowSampleData] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const navItems = [
    { key: 'dashboard' as const, label: 'Dashboard', icon: <FiGrid className="w-5 h-5" /> },
    { key: 'calllog' as const, label: 'Call Log', icon: <FiList className="w-5 h-5" /> },
    { key: 'faq' as const, label: 'FAQ Management', icon: <FiBookOpen className="w-5 h-5" /> },
    { key: 'settings' as const, label: 'Settings', icon: <FiSettings className="w-5 h-5" /> },
  ]

  const screenTitle = navItems.find(n => n.key === activeScreen)?.label || 'Dashboard'

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/30" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        {/* Sidebar */}
        <aside
          className={`fixed top-0 left-0 h-full w-64 z-50 transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col border-r border-border/20`}
          style={{ backgroundColor: 'hsl(35, 25%, 90%)' }}
        >
          {/* Logo */}
          <div className="p-5 border-b border-border/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary">
                <FiPhoneIncoming className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-bold text-base tracking-tight">VoiceReceptionist</h1>
                <p className="text-xs text-muted-foreground">AI-Powered Front Desk</p>
              </div>
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 p-3 space-y-1">
            {navItems.map(item => (
              <button
                key={item.key}
                onClick={() => { setActiveScreen(item.key); setSidebarOpen(false) }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeScreen === item.key ? 'bg-primary text-primary-foreground shadow-sm' : 'hover:bg-secondary text-foreground'}`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {/* Agent status */}
          <div className="p-3 border-t border-border/20">
            <AgentStatusSection activeAgentId={activeAgentId} />
          </div>
        </aside>

        {/* Main content */}
        <main className="lg:ml-64 min-h-screen flex flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-border/20 shadow-sm bg-background">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-muted/50">
                <FiMenu className="w-5 h-5" />
              </button>
              <h2 className="font-semibold text-lg tracking-tight">{screenTitle}</h2>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none hidden sm:block">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
          </header>

          {/* Content area */}
          <div className="flex-1 p-4 lg:p-6">
            {activeScreen === 'dashboard' && <DashboardScreen showSampleData={showSampleData} />}
            {activeScreen === 'calllog' && <CallLogScreen showSampleData={showSampleData} />}
            {activeScreen === 'faq' && <FAQManagementScreen />}
            {activeScreen === 'settings' && <SettingsScreen />}
          </div>
        </main>

        {/* Floating Chat Button */}
        {!chatOpen && (
          <button
            onClick={() => { setChatOpen(true); setActiveAgentId(BUSINESS_MANAGER_AGENT_ID) }}
            className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-xl hover:shadow-2xl transition-all hover:scale-105 bg-primary"
            aria-label="Open Business Manager Chat"
          >
            <FiMessageSquare className="w-6 h-6 text-primary-foreground" />
          </button>
        )}

        {/* Chat Drawer */}
        <ChatDrawer isOpen={chatOpen} onClose={() => { setChatOpen(false); setActiveAgentId(null) }} />
      </div>
    </ErrorBoundary>
  )
}
