import Toggle from '../ui/Toggle.jsx';

// Backend ke DEFAULT_FILTERS jaise hi
export const DEFAULT_FILTERS = {
  whatsappConfirmedOnly: true,
  onlyWithoutChatbot: false,
  onlyManualWhatsapp: false,
  websiteRequired: false,
  onlyWithoutWebsite: false,
  excludeExported: true,
};

const ROWS = [
  {
    key: 'whatsappConfirmedOnly',
    label: 'WhatsApp confirmed only',
    hint: 'Skip numbers that only came from the Google listing.',
  },
  {
    key: 'websiteRequired',
    label: 'Website required',
    hint: 'Skip businesses that have no website.',
  },
  {
    key: 'onlyWithoutWebsite',
    label: 'Only businesses without a website',
    hint: 'To pitch a website together with automation. Their numbers come from Google, so they cannot be confirmed.',
  },
  {
    key: 'onlyWithoutChatbot',
    label: 'Only websites without a chatbot',
    hint: 'Skip sites where a chat widget was found or could not be ruled out.',
  },
  {
    key: 'onlyManualWhatsapp',
    label: 'Only manual WhatsApp',
    hint: 'Skip businesses that already use a WhatsApp bot.',
  },
  {
    key: 'excludeExported',
    label: 'Hide leads I already exported',
    hint: 'Leads from earlier exports will not appear again.',
  },
];

export default function FilterToggles({ value, onChange }) {
  function set(key, on) {
    const next = { ...value, [key]: on };
    if (key === 'websiteRequired' && on) next.onlyWithoutWebsite = false;
    if (key === 'onlyWithoutWebsite' && on) {
      // Bina website wali business ke liye in teeno ka matlab nahi banta
      next.websiteRequired = false;
      next.whatsappConfirmedOnly = false;
      next.onlyWithoutChatbot = false;
      next.onlyManualWhatsapp = false;
    }
    onChange(next);
  }

  const noSite = value.onlyWithoutWebsite;
  const blockedByNoSite = ['whatsappConfirmedOnly', 'onlyWithoutChatbot', 'onlyManualWhatsapp', 'websiteRequired'];

  return (
    <ul className="divide-y divide-line">
      {ROWS.map(({ key, label, hint }) => {
        const disabled = noSite && blockedByNoSite.includes(key);
        return (
          <li key={key} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
            <div className={disabled ? 'opacity-50' : ''}>
              <div className="text-sm font-medium">{label}</div>
              <p className="mt-0.5 max-w-prose text-sm text-muted">{hint}</p>
            </div>
            <Toggle checked={!!value[key]} onChange={(on) => set(key, on)} disabled={disabled} label={label} />
          </li>
        );
      })}
    </ul>
  );
}
