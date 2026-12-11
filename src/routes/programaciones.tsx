import { createFileRoute } from '@tanstack/react-router';
import { Schedules } from '@/components/lam/schedules';
import { moduleSearch, pageHead } from '@/lib/lam-search';
import type { FilterState } from '@/components/lam/shared';
export const Route = createFileRoute('/programaciones')({
 validateSearch: moduleSearch,
 head:()=>pageHead('Programaciones','Configura horarios para tus automatizaciones.'),
 component: Page,
});
function Page() {const search=Route.useSearch();const navigate=Route.useNavigate();return <Schedules search={search} change={(value:FilterState)=>{void navigate({to:'.',search:prev=>({...prev,...value})});}}/>;}
