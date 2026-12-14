import { HandyLeiste } from '@/components/gta/Rahmen'

export default function MobileLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="gta g-seite g-m">
      <main>{children}</main>
      <HandyLeiste />
    </div>
  )
}
