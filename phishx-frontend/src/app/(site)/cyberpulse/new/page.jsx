import News from '../../../../site/pages/News';
import { metaOf } from '../../../../site/rooms';
export const metadata = metaOf('/cyberpulse/new');
export default function Page() { return <News newest />; }
