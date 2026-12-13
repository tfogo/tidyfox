import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { RELEASES_URL, REPO_URL } from '../../links'

const FAQ_ITEMS: { question: string; answer: ReactNode }[] = [
  {
    question: 'Is TidyFox free?',
    answer:
      'Yes. TidyFox is free and open source under the MIT License, with every feature included.',
  },
  {
    question: 'Is TidyFox open source?',
    answer: <>Yes. The source code is on GitHub under the MIT License: <a href={REPO_URL}>github.com/tfogo/tidyfox</a>. You&rsquo;re welcome to fork it.</>,
  },
  {
    question: 'Is TidyFox still being developed?',
    answer: <>TidyFox is a side project and isn&rsquo;t actively maintained, and there&rsquo;s no support. It doesn&rsquo;t update itself: new versions, if any, appear on <a href={RELEASES_URL}>GitHub</a>. You&rsquo;re welcome to fork it.</>,
  },
  {
    question: 'How does TidyFox compare to other Mac cleaners?',
    answer:
      'TidyFox covers the core storage cleanup tools \u2014 a disk explorer, junk scanner, duplicate finder and large file finder \u2014 and it\u2019s free and open source. No subscription, no bloat.',
  },
  {
    question: 'What exactly does TidyFox scan?',
    answer:
      'TidyFox scans your disk locally to calculate file sizes and group them by category, including app caches, logs, old installers, developer caches and the Trash. You can see everything it finds before deciding what to delete.',
  },
  {
    question: 'Does it scan personal files?',
    answer:
      'Yes \u2014 TidyFox reads files on your disk to calculate sizes and find duplicates. All scanning happens locally on your Mac. Your files and file lists are never uploaded anywhere. Nothing is deleted until you click Clean or Delete.',
  },
  {
    question: 'Does TidyFox upload my files or data?',
    answer:
      'No. All scans happen entirely on your Mac. Files and file lists are not uploaded.',
  },
  {
    question: 'Does TidyFox collect any data?',
    answer:
      'No. TidyFox makes no network requests at all: no analytics, no account and no update checks. Logs stay on your Mac.',
  },
  {
    question: 'What does TidyFox delete automatically?',
    answer:
      'Nothing on its own. Smart Scan pre-selects categories it considers safe to remove, such as caches, logs and the Trash. Everything still selected is deleted when you click Clean, so review the selection first.',
  },
  {
    question: 'Is it safe?',
    answer:
      'Nothing is deleted until you select items and click Clean or Delete. Disk Explorer asks you to confirm. Smart Scan\u2019s Clean deletes the selected items when you click it. Clean and Delete remove the selected items permanently; they are not moved to the Trash. Keep a backup.',
  },
  {
    question: 'Will this speed up my Mac?',
    answer:
      'TidyFox is about disk space, not performance. Your Mac already manages memory and processes well on its own \u2014 it doesn\u2019t need \u201coptimization.\u201d But if your disk is filling up, TidyFox helps you find what\u2019s taking space and clear it out.',
  },
  {
    question: 'How do I uninstall TidyFox?',
    answer:
      'Drag TidyFox to the Trash. To remove everything, also delete the TidyFox and com.tidyfox.tidyfox folders and files inside ~/Library/Application Support, ~/Library/Logs, ~/Library/Caches, ~/Library/Preferences and ~/Library/WebKit, and the ~/.config/tidyfox folder (created if you turned on Debug Logging).',
  },
  {
    question: 'What macOS versions are supported?',
    answer:
      'TidyFox works on macOS 12 (Monterey) and later. Currently only Apple Silicon Macs are supported.',
  },
  {
    question: 'Who is this for?',
    answer:
      'TidyFox is for people who want to understand what\u2019s taking up disk space, clean up safely and manually, and use a simple tool without subscriptions or bloat. If you want automated \u201coptimization,\u201d this probably isn\u2019t for you.',
  },
]

// Native <details> disclosures: they work without JavaScript, and find-in-page can open them.
// Sharing a name makes them an exclusive group, so opening one question closes the others.
export default function FaqSection() {
  return (
    <section id="faq" className="faq site-section">
      <div className="container">
        <div className="section-header">
          <h2>Frequently Asked Questions</h2>
        </div>
        <div className="faq-list">
          {FAQ_ITEMS.map(({ question, answer }) => (
            <details key={question} name="faq" className="faq-question">
              <summary>
                {question}
                <ChevronDown className="faq-question__icon" size={16} aria-hidden="true" />
              </summary>
              <p className="faq-question__answer">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
