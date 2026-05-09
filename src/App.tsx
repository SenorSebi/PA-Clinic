import { CaseProvider, useCaseContext } from './context/CaseContext';
import { AppLayout } from './components/layout/AppLayout';
import { Step0Registration } from './views/Step0Registration';
import { Step1Referral }     from './views/Step1Referral';
import { Step2PatientPrep }  from './views/Step2PatientPrep';
import { Step3ClinicData }   from './views/Step3ClinicData';
import { Step4Synthesis }    from './views/Step4Synthesis';
import { Step5Output }       from './views/Step5Output';
import { Step6FollowUp }     from './views/Step6FollowUp';
import './styles/app.css';

function ActiveView() {
  const { state } = useCaseContext();
  switch (state.currentStatus) {
    case '0_REGISTRATION': return <Step0Registration />;
    case '1_REFERRAL':     return <Step1Referral />;
    case '2_PREP':         return <Step2PatientPrep />;
    case '3_CLINIC':       return <Step3ClinicData />;
    case '4_SYNTHESIS':    return <Step4Synthesis />;
    case '5_OUTPUT':       return <Step5Output />;
    case '6_FOLLOWUP':     return <Step6FollowUp />;
  }
}

export default function App() {
  return (
    <CaseProvider>
      <AppLayout>
        <ActiveView />
      </AppLayout>
    </CaseProvider>
  );
}
