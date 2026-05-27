'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { validateContractFile, formatBytes, cn } from '@/lib/utils'

export default function NewContractPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [status, setStatus] = useState<'idle' | 'uploading' | 'analyzing' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [contractId, setContractId] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const f = acceptedFiles[0]
    if (!f) return
    const err = validateContractFile(f)
    if (err) { setError(err); return }
    setFile(f)
    setName(f.name.replace(/\.[^/.]+$/, ''))
    setError(null)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) return

    setError(null)
    setStatus('uploading')
    setProgress(20)

    try {
      // Upload contract
      const formData = new FormData()
      formData.append('file', file)
      formData.append('name', name)

      const uploadRes = await fetch('/api/contracts', { method: 'POST', body: formData })
      const uploadData = await uploadRes.json()

      if (!uploadRes.ok) {
        if (uploadData.code === 'LIMIT_REACHED') {
          setError('You\'ve reached your monthly review limit. Upgrade your plan to continue.')
        } else {
          setError(uploadData.error ?? 'Upload failed')
        }
        setStatus('error')
        return
      }

      const id = uploadData.contract.id
      setContractId(id)
      setProgress(50)
      setStatus('analyzing')

      // Trigger analysis
      const analyzeRes = await fetch(`/api/contracts/${id}/analyze`, { method: 'POST' })
      const analyzeData = await analyzeRes.json()

      if (!analyzeRes.ok) {
        setError(analyzeData.error ?? 'Analysis failed')
        setStatus('error')
        return
      }

      setProgress(100)
      setStatus('done')

      // Redirect to results after brief pause
      setTimeout(() => router.push(`/dashboard/contracts/${id}`), 1000)
    } catch (err) {
      setError('Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  const isLoading = status === 'uploading' || status === 'analyzing'

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">New Contract Review</h1>
        <p className="text-gray-500 mt-1">Upload a PDF or DOCX and get an AI risk analysis in under 30 seconds.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dropzone */}
        <div>
          {!file ? (
            <div
              {...getRootProps()}
              className={cn(
                'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors',
                isDragActive ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
              )}
            >
              <input {...getInputProps()} />
              <Upload className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-gray-700">
                {isDragActive ? 'Drop to upload' : 'Drop your contract here'}
              </p>
              <p className="text-xs text-gray-400 mt-1">or click to browse · PDF or DOCX · Max 50 MB</p>
            </div>
          ) : (
            <div className="flex items-center gap-4 rounded-xl border bg-gray-50 p-4">
              <div className="h-10 w-10 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                <FileText className="h-5 w-5 text-indigo-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                <p className="text-xs text-gray-500">{formatBytes(file.size)}</p>
              </div>
              {!isLoading && (
                <button type="button" onClick={() => { setFile(null); setName('') }}>
                  <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Contract name */}
        {file && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contract name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              disabled={isLoading}
              className="w-full h-10 rounded-lg border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
              placeholder="e.g. Vendor NDA — Acme Corp"
            />
          </div>
        )}

        {/* Progress */}
        {isLoading && (
          <div className="rounded-xl border bg-indigo-50 p-4">
            <div className="flex items-center gap-3 mb-3">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              <span className="text-sm font-medium text-indigo-900">
                {status === 'uploading' ? 'Uploading and extracting text…' : 'Analyzing with GPT-4o…'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-indigo-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all duration-1000"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-indigo-600 mt-2">
              {status === 'analyzing' ? 'This takes 15–30 seconds depending on contract length' : 'Processing your document…'}
            </p>
          </div>
        )}

        {/* Success */}
        {status === 'done' && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
            <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-green-900">Analysis complete!</p>
              <p className="text-xs text-green-700">Redirecting to your results…</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Submit */}
        {file && status === 'idle' && (
          <button
            type="submit"
            className="w-full h-12 rounded-lg bg-indigo-600 text-sm font-medium text-white hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
          >
            <Upload className="h-4 w-4" />
            Analyze contract
          </button>
        )}

        {status === 'error' && (
          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="w-full h-12 rounded-lg border text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Try again
          </button>
        )}
      </form>
    </div>
  )
}
