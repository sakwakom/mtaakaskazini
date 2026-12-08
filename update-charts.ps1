# Create the new Scatter component
$scatterCode = @"
'use client'

import { useState } from 'react'

export function TeamScatter({
  data,
  logos = {},
  xLabel,
  yLabel,
}: {
  data: { team: string; cs: number; fts: number }[]
  logos?: Record<string, string>
  xLabel: string
  yLabel: string
}) {
  const [hovered, setHovered] = useState<string | null>(null)

  const maxX = Math.max(...data.map((d) => d.cs), 1)
  const maxY = Math.max(...data.map((d) => d.fts), 1)

  return (
    <div className="relative w-full h-[350px] border-l border-b border-dotted border-white/20 mt-6 mb-12 ml-6">
      <div className="absolute -left-6 top-1/2 -translate-y-1/2 -rotate-90 font-mono text-[10px] uppercase tracking-widest text-white/40 whitespace-nowrap">
        {yLabel}
      </div>
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-widest text-white/40 whitespace-nowrap">
        {xLabel}
      </div>

      {[0.25, 0.5, 0.75, 1].map((p) => (
        <div key={\`y-\${p}\`} className="absolute w-full border-t border-dotted border-white/10" style={{ bottom: \`\${p * 100}%\` }} />
      ))}
      {[0.25, 0.5, 0.75, 1].map((p) => (
        <div key={\`x-\${p}\`} className="absolute h-full border-l border-dotted border-white/10" style={{ left: \`\${p * 100}%\` }} />
      ))}

      {data.map((d) => {
        const left = (d.cs / maxX) * 100
        const bottom = (d.fts / maxY) * 100
        const logo = logos[d.team.toLowerCase().trim()]
        const isHovered = hovered === d.team

        return (
          <div
            key={d.team}
            className="absolute -translate-x-1/2 translate-y-1/2 cursor-pointer z-10 hover:z-50"
            style={{ left: \`\${left}%\`, bottom: \`\${bottom}%\` }}
            onMouseEnter={() => setHovered(d.team)}
            onMouseLeave={() => setHovered(null)}
          >
            <div className={\`relative flex h-8 w-8 items-center justify-center rounded-full bg-[#101a14] border border-white/20 shadow-card transition-transform \${isHovered ? 'scale-125 border-[#83c68e]' : ''}\`}>
              {logo ? (
                <img src={logo} alt={d.team} className="h-5 w-5 object-contain" />
              ) : (
                <span className="text-[10px] font-bold text-white">{d.team.substring(0, 2)}</span>
              )}
            </div>
            
            {isHovered && (
              <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-2 text-[11px] font-mono text-white shadow-float z-50">
                <strong className="text-white font-sans text-[13px] block mb-1">{d.team}</strong>
                <span className="text-[#83c68e]">{d.cs} Clean Sheets</span>
                <br />
                <span className="text-[#ef4444]">{d.fts} Failed to Score</span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
"@

New-Item -ItemType Directory -Force -Path "src/components" | Out-Null
Set-Content -Path "src/components/TeamScatter.tsx" -Value $scatterCode -Encoding UTF8

Write-Host "TeamScatter.tsx created successfully." -ForegroundColor Green
Write-Host "Please manually replace the contents of src/lib/scoreStats.ts and src/components/ScorelineCharts.tsx with the provided code blocks." -ForegroundColor Yellow