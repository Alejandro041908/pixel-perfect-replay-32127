import { createFileRoute } from '@tanstack/react-router';
import { Executions } from '@/components/lam/executions';
import { moduleSearch, pageHead } from '@/lib/lam-search';
import type { FilterState } from '@/components/lam/shared';
export const Route = createFileRoute('/ejecuciones')({
 validateSearch: moduleSearch,
 head:()=>pageHead('Ejecuciones','Supervisa el estado y el historial de tus ejecuciones.'),
 component: Page,
});
function Page() {const search=Route.useSearch();const navigate=Route.useNavigate();return <Executions search={search} change={(value:FilterState)=>{void navigate({to:'.',search:prev=>({...prev,...value})});}}/>;}
