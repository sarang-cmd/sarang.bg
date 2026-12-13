import { useMemo, useState } from 'react';
import Icon from './Icons.jsx';
import { useCopy } from './util.js';

const placements = [
  { id: 'desktop', label: 'Windows or Mac desktop', detail: 'A wide 16:9 background with room for icons and widgets.', ratio: '16:9', instruction: 'Keep the composition balanced for a desktop, with a calm central area for widgets and icons.' },
  { id: 'bonjourr', label: 'Bonjourr or a browser start page', detail: 'A clean background behind a clock and shortcuts.', ratio: '16:9', instruction: 'Leave the middle and upper-middle visually quiet so a clock, greetings, and shortcuts remain readable.' },
  { id: 'phone', label: 'Phone lock or home screen', detail: 'A tall composition for a mobile display.', ratio: '9:19.5', instruction: 'Use a tall 9:19.5 canvas and keep important details away from the clock and home-screen icon areas.' },
  { id: 'website', label: 'Website or hero section', detail: 'A wide visual with space for a headline.', ratio: '16:9', instruction: 'Create a wide hero image with negative space on the left for a headline and call to action.' },
];
const goals = [
  { id: 'widgets', label: 'Leave room for widgets', detail: 'Keep the centre calm and readable.', instruction: 'Keep the central area relatively clear of distracting detail and avoid placing important objects behind widgets.' },
  { id: 'subject', label: 'Move the subject to the side', detail: 'Make space without losing the subject.', instruction: 'Place the main subject on the right third of the frame while preserving its proportions and visual importance.' },
  { id: 'minimal', label: 'Change as little as possible', detail: 'Outpaint only; no redesign.', instruction: 'Only extend the surrounding canvas. Do not move, replace, duplicate, distort, or restyle the original subject.' },
  { id: 'creative', label: 'A more cinematic feel', detail: 'Allow a subtle atmospheric treatment.', instruction: 'You may subtly enrich the atmosphere and colour harmony, but keep the original subject recognizable and photorealistic where applicable.' },
];

function promptFor(placement, goal) {
  return `Expand the uploaded image to a ${placement.ratio} aspect ratio using generative outpainting.\n\n${placement.instruction}\n${goal.instruction}\n\nPreserve the original subject, proportions, details, lighting, colours, textures, perspective, and photographic style. Extend the surroundings naturally instead of cropping or stretching the original. Blend new areas seamlessly and do not add text, logos, UI elements, or extra subjects.\n\nOutput a high-resolution image that looks like the original naturally extended into its new canvas.`;
}

function CopyPrompt({ text, id, copied, copy }) {
  return <button type="button" className="button button-small button-outline" onClick={() => copy(text, id)}><Icon name={copied === id ? 'check' : 'copy'} size={14} />{copied === id ? 'Copied' : 'Copy prompt'}</button>;
}

export default function PromptWizard({ generalPrompt, basicPrompt }) {
  const [accepted, setAccepted] = useState(false);
  const [step, setStep] = useState(0);
  const [placement, setPlacement] = useState(placements[0]);
  const [goal, setGoal] = useState(goals[0]);
  const [prompt, setPrompt] = useState('');
  const [copied, copy] = useCopy();
  const recommended = useMemo(() => promptFor(placement, goal), [placement, goal]);
  const library = useMemo(() => [
    ...placements.slice(0, 3).map((place) => ({ title: `${place.label} / balanced`, text: promptFor(place, goals[0]) })),
    { title: 'Desktop / subject on the right', text: promptFor(placements[0], goals[1]) },
    { title: 'Desktop / minimal outpaint', text: promptFor(placements[0], goals[2]) },
    { title: 'Desktop / cinematic', text: promptFor(placements[0], goals[3]) },
    { title: 'Original general wallpaper prompt', text: generalPrompt },
    { title: 'Earlier basic outpainting prompt', text: basicPrompt },
  ], [generalPrompt, basicPrompt]);

  const finish = (nextGoal) => {
    setGoal(nextGoal);
    setPrompt(promptFor(placement, nextGoal));
    setStep(3);
  };
  const skip = () => {
    setPrompt(recommended);
    setStep(3);
  };

  return (
    <div className="prompt-wizard">
      <div className="disclosure"><Icon name="info" size={21} /><div><h3>Before you use a prompt</h3><p>These are starting points, not guarantees. Image editors can change details, people, logos, or text even when asked not to. Only upload images you have permission to edit, avoid sensitive images, and review the result and source license before publishing.</p></div></div>
      {step === 0 && <div className="wizard-start"><span className="eyebrow">A small quiz / a better starting point</span><h3>Where are you putting your image?</h3><p>Answer two quick questions and get a prompt tailored to the space. You can also skip straight to the prompt library.</p><label className="disclosure-check"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span>I understand the disclosure above.</span></label><div className="wizard-actions"><button type="button" className="button button-primary" disabled={!accepted} onClick={() => setStep(1)}>Start the quiz <Icon name="arrowRight" size={15} /></button><button type="button" className="button button-text" onClick={skip}>Skip to prompts <Icon name="arrowUpRight" size={15} /></button></div></div>}
      {step === 1 && <div className="wizard-step"><div className="wizard-progress"><span className="eyebrow">Question 1 of 2</span><span className="mono">01 / 02</span></div><h3>Where are you putting it?</h3><div className="wizard-options">{placements.map((item) => <button type="button" key={item.id} className={placement.id === item.id ? 'is-selected' : ''} onClick={() => { setPlacement(item); setStep(2); }}><strong>{item.label}</strong><span>{item.detail}</span><Icon name="arrowUpRight" size={15} /></button>)}</div><button type="button" className="text-button" onClick={() => setStep(0)}><Icon name="arrowLeft" size={14} /> Back</button></div>}
      {step === 2 && <div className="wizard-step"><div className="wizard-progress"><span className="eyebrow">Question 2 of 2 · {placement.label}</span><span className="mono">02 / 02</span></div><h3>What should the composition do?</h3><div className="wizard-options">{goals.map((item) => <button type="button" key={item.id} className={goal.id === item.id ? 'is-selected' : ''} onClick={() => finish(item)}><strong>{item.label}</strong><span>{item.detail}</span><Icon name="arrowUpRight" size={15} /></button>)}</div><button type="button" className="text-button" onClick={() => setStep(1)}><Icon name="arrowLeft" size={14} /> Back</button></div>}
      {step === 3 && <div className="wizard-result"><div className="wizard-progress"><span className="eyebrow">Your tailored starting point</span><button type="button" className="text-button" onClick={() => setStep(1)}>Retake quiz</button></div><div className="prompt-result-head"><div><h3>{placement.label}</h3><p>{goal.label} · edit the prompt freely before copying it.</p></div><CopyPrompt text={prompt || recommended} id="recommended-prompt" copied={copied} copy={copy} /></div><textarea className="prompt-editor" value={prompt || recommended} onChange={(event) => setPrompt(event.target.value)} aria-label="Your tailored prompt" rows={12} /></div>}
      <div className="prompt-library"><div className="library-heading"><div><span className="eyebrow">No quiz required</span><h3>Prompt library</h3></div><span className="mono">{library.length} variations</span></div>{library.map((item, index) => <details key={item.title} className="library-item" open={step === 3 && index === 0}><summary><span>{item.title}</span><Icon name="chevronDown" size={15} /></summary><div className="library-content"><CopyPrompt text={item.text} id={`library-${index}`} copied={copied} copy={copy} /><pre tabIndex={0}>{item.text}</pre></div></details>)}</div>
    </div>
  );
}
