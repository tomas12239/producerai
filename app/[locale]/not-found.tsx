import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata() {
  const t = await getTranslations('not_found')
  return {
    title: `${t('title')} - Producer AI`,
    description: t('description'),
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function NotFound() {
  const t = await getTranslations('not_found')
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 to-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": t('title'),
            "description": t('description'),
          })
        }}
      />
      <div className="text-center px-6 py-12 max-w-md mx-auto">
        <div className="mb-8">
          <div className="text-8xl font-bold text-slate-300 mb-4">404</div>
          <h1 className="text-2xl font-bold text-slate-900 mb-4">{t('title')}</h1>
          <p className="text-slate-600 mb-8">
            {t('description')}
          </p>
        </div>
        <div className="space-y-4">
          <Link href="/">
            <Button className="w-full">
              <span>{t('go_home')}</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
