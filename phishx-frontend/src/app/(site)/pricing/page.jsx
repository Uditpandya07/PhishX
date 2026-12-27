import Pricing from '../../../site/pages/Pricing';
import { metaOf } from '../../../site/rooms';
export const metadata = metaOf('/pricing');
export default function Page() { return <Pricing plan="free" />; }
