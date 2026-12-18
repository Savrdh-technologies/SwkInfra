import {notFound} from 'next/navigation';
import {ServicePage} from '../../components/site';
const names={transportation:'Road Transportation',equipment:'Equipment & JCB',materials:'Construction Materials'};
export function generateStaticParams(){return Object.keys(names).map(slug=>({slug}))}
export async function generateMetadata({params}){const {slug}=await params;return {title:(names[slug]||'Solutions')+' | SWK Infra & Logistics'}}
export default async function Page({params}){const {slug}=await params;if(!names[slug])notFound();return <ServicePage slug={slug}/>}
