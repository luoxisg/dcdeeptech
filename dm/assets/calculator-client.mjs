import { calculate } from './calculations.mjs';

const en = document.documentElement.lang === 'en';
const format = new Intl.NumberFormat(en ? 'en-SG' : 'zh-CN', { maximumSignificantDigits:6 });
for (const form of document.querySelectorAll('[data-calculator]')) {
  const output = form.querySelector('output');
  form.addEventListener('input',()=>{ output.textContent = ''; });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try {
      const values = Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value === '' ? NaN : Number(value)]));
      output.textContent = calculate(form.dataset.calculator,values).map(([value,unit])=>
        (value === null ? (en ? 'Not applicable' : '不适用') : format.format(value)) + ' ' + unit).join(' · ');
    } catch {
      output.textContent = en ? 'Check all values and their permitted ranges.' : '请检查各项数值及允许范围。';
    }
  });
}
