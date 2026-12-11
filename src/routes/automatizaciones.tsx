import { createFileRoute } from '@tanstack/react-router';
import { Automations } from '@/components/lam/automations';
import { moduleSearch, pageHead } from '@/lib/lam-search';
import type { FilterState } from '@/components/lam/shared';
export const Route = createFileRoute('/automatizaciones')({
 validateSearch: moduleSearch,
 head:()=>pageHead('Automatizaciones','Registra y administra tus programas automatizados.'),
 component: Page,
});
function Page() {const search=Route.useSearch();const navigate=Route.useNavigate();return <Automations search={search} change={(value:FilterState)=>{void navigate({to:'.',search:prev=>({...prev,...value})});}}/>;}
