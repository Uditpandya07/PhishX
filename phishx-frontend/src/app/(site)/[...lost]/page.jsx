import { notFound } from 'next/navigation';
import { metaOf } from '../../../site/rooms';
export const metadata = metaOf('lost');
/* Any address without a page of its own ends in the "not found" room of the new site. */
export default function Page() { notFound(); }
