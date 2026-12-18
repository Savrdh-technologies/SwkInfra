import {notFound} from 'next/navigation';
import Admin from '../page';
import {moduleRoutes} from '../modules';
export function generateStaticParams(){return Object.values(moduleRoutes).filter(Boolean).map(module=>({module}))}
export async function generateMetadata({params}){const {module}=await params;const title=Object.keys(moduleRoutes).find(k=>moduleRoutes[k]===module)||'Operations';return {title:title+' | SWK Operations Console'}}
export default async function ModulePage({params}){const {module}=await params;const initialPage=Object.keys(moduleRoutes).find(k=>moduleRoutes[k]===module);if(!initialPage||initialPage==='Overview')notFound();return <Admin initialPage={initialPage}/>}
