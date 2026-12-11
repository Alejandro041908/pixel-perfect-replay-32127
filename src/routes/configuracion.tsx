import { createFileRoute } from '@tanstack/react-router';
import { Configuration } from '@/components/lam/settings';
import { moduleSearch, pageHead } from '@/lib/lam-search';
import type { FilterState } from '@/components/lam/shared';
export const Route = createFileRoute('/configuracion')({
 validateSearch: moduleSearch,
 head:()=>pageHead('Configuración','Personaliza tu entorno de automatizaciones locales.'),
 component: Page,
});
function Page() {const search=Route.useSearch();const navigate=Route.useNavigate();return <Configuration search={search} change={(value:FilterState)=>{void navigate({to:'.',search:prev=>({...prev,...value})});}}/>;}
