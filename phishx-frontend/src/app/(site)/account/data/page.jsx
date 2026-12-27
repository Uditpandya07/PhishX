import Account from '../../../../site/pages/Account';
import { metaOf } from '../../../../site/rooms';
export const metadata = metaOf('/account/data');
export default function Page() { return <Account id="/account/data" />; }
