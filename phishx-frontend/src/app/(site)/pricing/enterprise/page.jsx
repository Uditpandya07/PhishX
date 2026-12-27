import Pricing from '../../../../site/pages/Pricing';
import { metaOf } from '../../../../site/rooms';
export const metadata = metaOf('/pricing/enterprise');
export default function Page() { return <Pricing plan="enterprise" />; }
