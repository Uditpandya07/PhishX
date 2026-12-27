import Pricing from '../../../../site/pages/Pricing';
import { metaOf } from '../../../../site/rooms';
export const metadata = metaOf('/pricing/pro');
export default function Page() { return <Pricing plan="pro" />; }
