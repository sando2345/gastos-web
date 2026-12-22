import { useState } from 'react'
import { telegramAPI } from '../lib/api'
import { useLoad } from '../lib/useLoad'
import { errorText } from '../lib/format'
import { useUiStore } from '../store/uiStore'
import { Loading, LoadError, Notice, Page } from '../components/ui'

const EXAMPLES = [
  ['12500 supermercado', 'Gasto de hoy'],
  ['8.900 almuerzo débito', 'Con otro medio de pago'],
  ['30000 bencina ayer', 'Con otra fecha'],
  ['ingreso 1500000 sueldo', 'Ingreso'],
  ['pasaje 45000 La Serena a Antofagasta 12/01', 'Pasaje; puedes agregar "vuelta 20/01"'],
]

export default function Telegram() {
  const notify = useUiStore((s) => s.notify)
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const { data, error, reload } = useLoad(async () => (await telegramAPI.status()).data.data as { configured: boolean; linked: boolean }, [])

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    try { await action() } catch (err) { notify(errorText(err, 'No se pudo completar. Intenta de nuevo.'), true) } finally { setBusy(false) }
  }
  const connect = () => run(async () => setLink((await telegramAPI.link()).data.data.url))
  const disconnect = () => confirm('¿Desconectar Telegram? Tus movimientos no se borran.') &&
    run(async () => { await telegramAPI.unlink(); setLink(''); notify('Telegram desconectado'); reload() })

  return (
    <Page title="Telegram">
      {error ? <LoadError text={error} retry={reload} /> : !data ? <Loading /> : !data.configured ? (
        <Notice title="El bot todavía no está activo" text="Falta crear el bot y guardar su clave en Supabase. Después podrás conectarlo desde aquí." />
      ) : (
        <>
          <section className="panel p-5 mb-6">
            {data.linked && !link ? (
              <>
                <p className="font-semibold">Telegram está conectado</p>
                <p className="text-ink-soft mt-1">Escríbele al bot y tus gastos aparecerán aquí.</p>
                <div className="flex flex-wrap gap-3 mt-4">
                  <button className="btn-secondary" onClick={connect} disabled={busy}>Conectar otro teléfono</button>
                  <button className="btn-danger" onClick={disconnect} disabled={busy}>Desconectar</button>
                </div>
              </>
            ) : link ? (
              <>
                <p className="font-semibold">Abre Telegram y toca Iniciar</p>
                <p className="text-ink-soft mt-1">El enlace es personal, sirve una vez y vence en 15 minutos.</p>
                <div className="flex flex-wrap gap-3 mt-4">
                  <a className="btn-primary" href={link} target="_blank" rel="noreferrer">Abrir Telegram</a>
                  <button className="btn-secondary" onClick={() => { setLink(''); reload() }}>Ya lo conecté</button>
                </div>
              </>
            ) : (
              <>
                <p>Conecta tu cuenta y registra gastos con un mensaje, sin abrir la app.</p>
                <button className="btn-primary mt-4" onClick={connect} disabled={busy}>{busy ? 'Conectando…' : 'Conectar Telegram'}</button>
              </>
            )}
          </section>
          <h2 className="text-lg font-semibold mb-2">Qué puedes escribir</h2>
          <ul className="panel divide-y divide-line">
            {EXAMPLES.map(([text, what]) => (
              <li key={text} className="px-4 py-3"><p className="font-medium">{text}</p><p className="text-sm text-ink-soft">{what}</p></li>
            ))}
          </ul>
        </>
      )}
    </Page>
  )
}
