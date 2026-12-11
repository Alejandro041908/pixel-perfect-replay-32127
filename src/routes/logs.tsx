import { createFileRoute } from '@tanstack/react-router';
import { Logs } from '@/components/lam/executions';
import { moduleSearch, pageHead } from '@/lib/lam-search';
import type { FilterState } from '@/components/lam/shared';
export const Route = createFileRoute('/logs')({
 validateSearch: moduleSearch,
 head:()=>pageHead('Logs','Consulta la salida y los mensajes de tus procesos.'),
 component: Page,
});
function Page() {const search=Route.useSearch();const navigate=Route.useNavigate();return <Logs search={search} change={(value:FilterState)=>{void navigate({to:'.',search:prev=>({...prev,...value})});}}/>;}
