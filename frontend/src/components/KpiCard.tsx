import { Card } from 'antd'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { NumberTicker } from '@/components/ui/number-ticker'

interface KpiCardProps {
  label: string
  value: number
  icon: LucideIcon
  iconClassName: string
  prefix?: string
  decimalPlaces?: number
  delay?: number
}

const KpiCard = ({
  label,
  value,
  icon: Icon,
  iconClassName,
  prefix,
  decimalPlaces = 0,
  delay = 0,
}: KpiCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
    whileHover={{ y: -4 }}
    className="h-full"
  >
    <Card
      variant="outlined"
      className="glass-card h-full !border-white/70 shadow-sm dark:!border-slate-700/70"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1 flex items-baseline gap-0.5 text-2xl font-bold tracking-tight tabular-nums text-ink sm:text-3xl">
            {prefix && <span className="text-xl">{prefix}</span>}
            <NumberTicker
              value={value}
              decimalPlaces={decimalPlaces}
              delay={delay}
              className="!text-inherit !tracking-tight"
            />
          </p>
        </div>
        <span
          className={`shrink-0 rounded-xl p-3 ${iconClassName}`}
          aria-hidden="true"
        >
          <Icon size={20} />
        </span>
      </div>
    </Card>
  </motion.div>
)

export default KpiCard
