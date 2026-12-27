/* Plans and paying for them. Razorpay handles the money; PhishX never sees a card number. */
import { api, why } from './api';
import { meNow, refresh, tierOf, wants } from './me';
import { ask, toast } from './ui';
import { stage } from '../engine/stage';

export const PLANS = {
  free: { path: '/pricing', name: 'Standard', price: '₹0', say: 'For checking the odd link.', has: ['Check links and email addresses', 'A verdict from the model', 'Your scan history', 'Community support'] },
  pro: { path: '/pricing/pro', name: 'Pro', price: '₹999', say: 'More checks, and the reasons behind each one.', has: ['Everything in Standard', 'All 22 measurements and the deeper checks', 'Higher scan limits', 'Alerts in Slack and Teams', 'Bulk email checks in Phyloc', 'Priority support'] },
  enterprise: { path: '/pricing/enterprise', name: 'Enterprise', price: '₹4,999', say: 'For security teams.', has: ['Everything in Pro', 'Access controls for your team', 'Your own webhook workflows', 'Priority support'] }
};
export const GRID = [['Link and email checks', 1, 1, 1], ['Verdict from the model', 1, 1, 1], ['Scan history', 1, 1, 1], ['All 22 measurements and deeper checks', 0, 1, 1], ['Higher scan limits', 0, 1, 1], ['Alerts in Slack and Teams', 0, 1, 1], ['Bulk email checks in Phyloc', 0, 1, 1], ['Team access controls', 0, 0, 1], ['Your own webhook workflows', 0, 0, 1], ['Support', 'Community', 'Priority', 'Priority']];

let script = null;
const razorpay = () => window.Razorpay ? Promise.resolve() : script || (script = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => { script = null; s.remove(); no(new Error('Razorpay could not be loaded. An ad blocker may be in the way.')); }; document.head.append(s); }));
/* busy(true) while something is on its way, so the button can say so. */
export async function upgrade(id, busy) {
  const plan = PLANS[id], user = meNow().user;
  if (!user) { if (await ask({ title: 'Make an account first.', text: `${plan.name} belongs to an account, so we need one before you pay.`, yes: 'Create an account' })) { wants(plan.path); stage.navigate('/signup'); } return; }
  if (tierOf(user) !== 'free' && !await ask({ title: `Move to ${plan.name}?`, text: `${plan.name} starts today at ${plan.price} a month, and ${PLANS[tierOf(user)].name} ends the same day. Days left on it are not refunded.`, yes: `Move to ${plan.name}`, no: 'Not now' })) return;
  busy(true);
  try {
    const [o] = await Promise.all([api.post('/payments/create-subscription', { plan_id: id }), razorpay()]);
    const box = new window.Razorpay({
      key: o.key_id, amount: o.amount, currency: o.currency, name: 'PhishX', description: `${plan.name} plan`, subscription_id: o.subscription_id, prefill: { name: user.name || '', email: user.email || '' }, theme: { color: '#1b45f0' }, modal: { ondismiss: () => busy(false) },
      async handler(r) {
        try { await api.post('/payments/verify-payment', { razorpay_payment_id: r.razorpay_payment_id, razorpay_subscription_id: r.razorpay_subscription_id, razorpay_signature: r.razorpay_signature, plan_id: id }); await refresh(); toast(`Welcome to ${plan.name}. Everything in it is open now.`); stage.navigate('/account/plan'); }
        catch (e) { ask({ title: 'We could not confirm the payment.', text: `${why(e)} If money left your account, write to us and we will sort it out.`, yes: 'Contact support', no: 'Close' }).then(y => y && stage.navigate('/contact')); }
        busy(false);
      }
    });
    box.on('payment.failed', r => toast('The payment did not go through. ' + (r.error && r.error.description || 'Please try again.'))); box.open();
  } catch (e) { busy(false); toast(why(e, 'The payment could not be started.')); }
}
export const planOf = u => PLANS[tierOf(u)];
