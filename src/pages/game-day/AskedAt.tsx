import BusinessOutlined from '@mui/icons-material/BusinessOutlined'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import type { GameDayAskedAt } from '../../content/types'

const CHIP_SX = { height: 22, fontSize: '0.6875rem', maxWidth: '100%' } as const

/** Where a 🏢 question was asked: company · role, then round and level — one row per bank entry. */
export default function AskedAt({ entries }: { entries: GameDayAskedAt[] }) {
  return (
    <Stack spacing={0.5} sx={{ mt: 0.75 }}>
      {entries.map((a, i) => (
        <Stack key={a.bank ?? i} direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
          {a.companies.map((c) => (
            <Chip
              key={`${c.company}-${c.role}`}
              size="small"
              color="primary"
              variant="outlined"
              icon={<BusinessOutlined />}
              label={c.role ? `${c.company} · ${c.role}` : c.company}
              sx={{ ...CHIP_SX, '& .MuiChip-icon': { fontSize: '0.9rem' } }}
            />
          ))}
          {a.round && <Chip size="small" label={a.round} sx={CHIP_SX} />}
          {a.level && <Chip size="small" label={a.level} sx={CHIP_SX} />}
        </Stack>
      ))}
    </Stack>
  )
}
