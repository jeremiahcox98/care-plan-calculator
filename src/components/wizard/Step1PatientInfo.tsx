interface Step1PatientInfoProps {
  data: {
    name: string;
  };
  onChange: (data: any) => void;
}

function Step1PatientInfo({ data, onChange }: Step1PatientInfoProps) {
  return (
    <div>
      <h2>Patient Information</h2>
      <p style={{ color: '#666', marginBottom: '2rem' }}>
        Enter the patient's basic information to get started.
      </p>

      <div className="form-group">
        <label htmlFor="patient-name">Patient Name *</label>
        <input
          id="patient-name"
          type="text"
          value={data.name}
          onChange={(e) => onChange({ ...data, name: e.target.value })}
          placeholder="Enter patient name"
          required
        />
      </div>
    </div>
  );
}

export default Step1PatientInfo;

