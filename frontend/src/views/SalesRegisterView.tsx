
import { useRef, useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  FileCheck,
  AlertTriangle,
  Ban,
  Download,
  Search,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  Clock3,
  X,
  AlertCircle,
  Database,
  PackageCheck,
  ListChecks,
} from "lucide-react";

const API_URL = "http://localhost:3001/api/sales-register";

const summaryCards = [
  {
    label: "Total Documents",
    value: "—",
    note: "Processed documents",
    icon: FileSpreadsheet,
    color: "purple",
  },
  {
    label: "Ready for Odoo",
    value: "—",
    note: "Validated documents",
    icon: FileCheck,
    color: "green",
  },
  {
    label: "Blocked Documents",
    value: "—",
    note: "Require correction",
    icon: AlertTriangle,
    color: "red",
  },
  {
    label: "Excluded Items",
    value: "—",
    note: "Zero-value unmapped",
    icon: Ban,
    color: "amber",
  },
];

interface DocumentFillDownSummary {
  documentHeadersFound: number;
  rowsWithDocumentContext: number;
  rowsWithoutDocumentContext: number;
  filledCounts: Record<string, number>;
  totalValuesFilled: number;
}

type SqlRow = Record<string, unknown>;

interface ProcessingResults {
  documentValidation: SqlRow[];
  lineValidation: SqlRow[];
  excludedItems: SqlRow[];
  blockingLines: SqlRow[];
  odooFile: SqlRow[];
}

interface ProcessingLog {
  procedure: string;
  status: string;
}

interface UploadResult {
  success: boolean;
  message: string;
  filename?: string;
  totalRows?: number;
  totalColumns?: number;
  sourceRows?: number;
  validRows?: number;
  excludedEmptyRows?: number;
  importedRows?: number;
  destination?: string;
  documentFillDown?: DocumentFillDownSummary;

  processingLog?: ProcessingLog[];
  processingResults?: ProcessingResults;
  status?: string;
}


function SalesRegisterView() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [uploadResult, setUploadResult] =
    useState<UploadResult | null>(null);

  const [uploadCompleted, setUploadCompleted] =
    useState<UploadResult | null>(null);
  
  const [activeResultTab, setActiveResultTab] =
  useState<keyof ProcessingResults>("documentValidation");

const [processingResults, setProcessingResults] =
  useState<ProcessingResults | null>(null);

  const [showUploadConfirmation, setShowUploadConfirmation] =
    useState(false);
  const [resultSearch, setResultSearch] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resultTabConfig = [
  { id: "documentValidation", label: "Document Validation" },
  { id: "lineValidation", label: "Line Validation" },
  { id: "excludedItems", label: "Excluded Items" },
  { id: "blockingLines", label: "Blocking Lines" },
  { id: "odooFile", label: "Final Odoo File" },
] as const;

const currentResultRows = processingResults?.[activeResultTab] ?? [];
const filteredResultRows = currentResultRows.filter((row) =>
  Object.values(row).some((value) =>
    String(value ?? "").toLowerCase().includes(resultSearch.toLowerCase())
  )
);

const documentValidationRow = processingResults?.documentValidation[0];
const lineValidationRow = processingResults?.lineValidation[0];
const documentPassed = String(documentValidationRow?.DocumentValidationStatus ?? "").startsWith("PASS");
const linePassed = String(lineValidationRow?.LineValidationStatus ?? "").startsWith("PASS");
const stepProcedures = [
  "dbo.sp_Repair_LHSalesRegisterItemCodes",
  "dbo.sp_Load_CleansedLHSalesRegister",
  "dbo.sp_Load_wrk_LHSalesRegister",
  "dbo.sp_Match_LHSalesRegisterSRV",
  "dbo.sp_GenerateLHSalesRegisterOdooLoad",
];
const completedProcedures = uploadCompleted?.processingLog ?? [];
const isProcessingComplete = Boolean(uploadCompleted?.processingResults);
const processSteps = [
  { title: "Upload Sales Register", detail: "CSV file received", done: Boolean(selectedFile || uploadCompleted) },
  { title: "Validate CSV", detail: "Required columns and rows checked", done: Boolean(uploadResult || uploadCompleted) },
  { title: "Repair Item Codes", detail: "Normalize item code references", done: completedProcedures.some((x) => x.procedure === stepProcedures[0] && x.status === "COMPLETED") },
  { title: "Load Cleansed Records", detail: "Move validated rows to cleansed data", done: completedProcedures.some((x) => x.procedure === stepProcedures[1] && x.status === "COMPLETED") },
  { title: "Load Working Records", detail: "Prepare working sales register", done: completedProcedures.some((x) => x.procedure === stepProcedures[2] && x.status === "COMPLETED") },
  { title: "Match Sales Register", detail: "Match records against SRV", done: completedProcedures.some((x) => x.procedure === stepProcedures[3] && x.status === "COMPLETED") },
  { title: "Generate Odoo Load File", detail: "Build final Odoo-ready output", done: completedProcedures.some((x) => x.procedure === stepProcedures[4] && x.status === "COMPLETED") || isProcessingComplete },
];

const totalDocuments =
  processingResults?.documentValidation.reduce(
    (sum, row) => sum + Number(row.Documents || 0),
    0
  ) ?? 0;

const readyDocuments =
  processingResults?.documentValidation.find(
    (row) => row.DocumentValidationStatus === "PASS - READY FOR ODOO"
  );

const blockedDocuments =
  processingResults?.documentValidation.find(
    (row) => row.DocumentValidationStatus === "FAIL - DOCUMENT HAS INVALID LINE"
  );

const excludedItemCount =
  processingResults?.excludedItems.reduce(
    (sum, row) => sum + Number(row.SalesRows || 0),
    0
  ) ?? 0;

const summaryValues = {
  totalDocuments,
  readyDocuments: Number(readyDocuments?.Documents || 0),
  blockedDocuments: Number(blockedDocuments?.Documents || 0),
  excludedItems: excludedItemCount,
};

  const handleFile = (file?: File) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setSelectedFile(null);
      setUploadResult(null);
      setUploadCompleted(null);
      setProcessingResults(null);
      setFileError("Invalid file format. Please select a CSV file.");
      return;
    }

    setSelectedFile(file);
    setFileError("");
    setUploadResult(null);
    setUploadCompleted(null);
    setProcessingResults(null);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files[0]);
  };

  // STEP 1: Validate CSV without modifying SQL data.
  const handleValidateCSV = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setFileError("");
    setUploadResult(null);
    setUploadCompleted(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${API_URL}/preview`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "CSV validation failed.");
      }

      setUploadResult(result);
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : "Unable to validate CSV file."
      );
    } finally {
      setIsUploading(false);
    }
  };

  // STEP 2: Upload CSV after user confirmation.
  const handleStartUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setFileError("");
    setShowUploadConfirmation(false);
    setUploadCompleted(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("confirmReset", "true");

      const response = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Sales Register upload failed.");
      }

      setUploadCompleted(result);
      setProcessingResults(result.processingResults || null);
      setActiveResultTab("documentValidation");

      setUploadResult(null);
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : "Unable to upload Sales Register."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="sales-register-page">
      {/* STRIDE PAGE HEADER */}
      <div className="stride-page-hero">
        <div className="stride-hero-copy">
          <div className="page-breadcrumb">
            Workspace <ChevronRight size={13} /> Sales Management <ChevronRight size={13} /> Sales Register
          </div>
          <span className="stride-eyebrow">STRIDE · SALES OPERATIONS</span>
          <h1>Sales Register Processing</h1>
          <p>Validate Lighthouse sales data, process records, and prepare your Odoo load file.</p>
        </div>
        <div className="stride-hero-mark"><PackageCheck size={42} /><span>DATA INTEGRATION</span></div>
      </div>

      {/* UPLOAD PANEL */}
      <section className="upload-panel">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(event) => handleFile(event.target.files?.[0])}
        />

        <div className="upload-heading">
          <div className="upload-heading-icon">
            <UploadCloud size={22} />
          </div>

          <div>
            <h2>Upload Sales Register</h2>
            <p>Select a Lighthouse Sales Register file to begin processing.</p>
          </div>
        </div>

        <div
          className={`upload-dropzone ${isDragging ? "dragging" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <div className="excel-icon">
            <FileSpreadsheet size={30} />
          </div>

          <h3>Drag and drop your Sales Register here</h3>
          <p>Or browse files from your computer</p>

          <button
            className="browse-button"
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            Choose File
          </button>

          <span className="upload-hint">
            CSV format only · Maximum 25 MB
          </span>
        </div>

        <div className="upload-actions">
          <div className="selected-file">
            <div className="file-icon-small">
              <FileSpreadsheet size={19} />
            </div>

            <div>
              <strong>
                {selectedFile ? selectedFile.name : "No file selected"}
              </strong>

              <span>
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(2)} KB · Ready to validate`
                  : "Waiting for upload"}
              </span>
            </div>
          </div>

          {uploadResult && (
            <div className="inline-validation-stats">
              <div className="inline-validation-stat success">
                <span>CSV Validation</span>
                <strong><CheckCircle2 size={14} /> Successful</strong>
              </div>
              <div className="inline-validation-stat">
                <span>Total Rows</span>
                <strong>{uploadResult.totalRows?.toLocaleString() ?? "—"}</strong>
              </div>
              <div className="inline-validation-stat">
                <span>Total Columns</span>
                <strong>{uploadResult.totalColumns ?? "—"}</strong>
              </div>
            </div>
          )}

          <button
            className="process-button"
            disabled={!selectedFile || isUploading}
            onClick={handleValidateCSV}
          >
            <RefreshCw
              size={16}
              className={isUploading ? "spin" : ""}
            />

            {isUploading ? "Validating..." : "Validate CSV"}
          </button>
        </div>

        {fileError && (
          <p className="upload-error">{fileError}</p>
        )}
      </section>

      {/* VALIDATION RESULTS */}
      {uploadResult && (
        <>
          {uploadResult.documentFillDown && (
  <section className="filldown-panel">
    <div className="filldown-header">
      <div>
        <h3>Document Information Fill-Down</h3>
        <p>
          Document-level information automatically carried
          into blank continuation rows.
        </p>
      </div>

      <span className="filldown-status">
        <CheckCircle2 size={15} />
        Applied
      </span>
    </div>

    <div className="filldown-stats">
      <div>
        <span>Document Headers</span>
        <strong>
          {uploadResult.documentFillDown.documentHeadersFound}
        </strong>
      </div>

      <div>
        <span>Rows with Document Context</span>
        <strong>
          {uploadResult.documentFillDown.rowsWithDocumentContext}
        </strong>
      </div>

      <div>
        <span>Values Filled</span>
        <strong>
          {uploadResult.documentFillDown.totalValuesFilled}
        </strong>
      </div>

      <div>
        <span>Rows without Context</span>
        <strong>
          {uploadResult.documentFillDown.rowsWithoutDocumentContext}
        </strong>
      </div>
    </div>

    <div className="filldown-table">
      <h4>Field-Level Fill-Down Details</h4>

      {[
        "Order No",
        "Order Date",
        "Settlement Date And Time",
        "Document Number",
        "Document Date",
        "LoadOut No",
        "LoadOut Status",
      ].map((field) => (
        <div className="filldown-row" key={field}>
          <span>{field}</span>
          <strong>
            {(
              uploadResult.documentFillDown?.filledCounts[field] ?? 0
            ).toLocaleString()}
          </strong>
        </div>
      ))}
    </div>
  </section>
)}


<section className="import-analysis-panel">
  <div className="import-analysis-heading">
    <div>
      <h3>Import Row Analysis</h3>
      <p>
        Review valid sales records and excluded empty rows
        before importing into SQL Server.
      </p>
    </div>

    <span className="import-analysis-badge">
      <CheckCircle2 size={15} />
      Analyzed
    </span>
  </div>

  <div className="import-analysis-grid">
    <div className="import-analysis-card">
      <span>Original CSV Rows</span>
      <strong>
        {uploadResult.sourceRows?.toLocaleString() ?? "—"}
      </strong>
      <small>Records detected in source file</small>
    </div>

    <div className="import-analysis-card valid">
      <span>Valid Sales Rows</span>
      <strong>
        {uploadResult.validRows?.toLocaleString() ?? "—"}
      </strong>
      <small>Records prepared for SQL import</small>
    </div>

    <div className="import-analysis-card excluded">
      <span>Empty Rows Excluded</span>
      <strong>
        {uploadResult.excludedEmptyRows?.toLocaleString() ?? "—"}
      </strong>
      <small>All six detail fields are blank</small>
    </div>

    <div className="import-analysis-card">
      <span>Rows Imported into SQL</span>
      <strong>Pending</strong>
      <small>Waiting for upload confirmation</small>
    </div>
  </div>

  <div className="import-analysis-note">
    <CheckCircle2 size={17} />
    <p>
      Only completely empty sales-detail rows are excluded.
      Valid zero-value transactions are retained.
    </p>
  </div>
</section>

          <section className="upload-confirmation-panel">
            <div>
              <h3>Ready to start a new processing run?</h3>

              <p>
                {uploadResult.totalRows?.toLocaleString()} records
                passed CSV validation. No database changes have been made yet.
              </p>
            </div>

            <button
              className="process-button"
              disabled={isUploading}
              onClick={() => setShowUploadConfirmation(true)}
            >
              Start New Processing Run
            </button>
          </section>
        </>
      )}

      {/* UPLOAD SUCCESS */}
      {uploadCompleted && (
        <div className="upload-success-message">
          <CheckCircle2 size={22} />

          <div>
            <strong>Sales Register uploaded successfully!</strong>

            <p>
              {uploadCompleted.importedRows?.toLocaleString()} records
              inserted.
            </p>
          </div>
        </div>
      )}

      {/* VALIDATION STATUS + RESULTS WORKSPACE */}
      <div className="stride-workspace-grid">
        <main className="stride-main-column">
          <section className="validation-status-section">
            <div className="section-heading">
              <div>
                <h2>Validation Overview</h2>
                <p>Document and sales-line validation results from the processing engine.</p>
              </div>
              <span className={`last-processed ${uploadCompleted ? "is-complete" : ""}`}>
                <Clock3 size={14} /> {uploadCompleted ? "Latest run completed" : "Awaiting processing"}
              </span>
            </div>
            <div className="validation-message-grid">
              <article className={`validation-message-card ${documentPassed ? "passed" : processingResults ? "warning" : "pending"}`}>
                <div className="validation-message-icon">{documentPassed ? <CheckCircle2 size={24} /> : processingResults ? <AlertCircle size={24} /> : <FileCheck size={24} />}</div>
                <div className="validation-message-content">
                  <div className="validation-message-top"><strong>Document Validation</strong><span className="validation-pill">{String(documentValidationRow?.DocumentValidationStatus ?? (uploadCompleted ? "NO RESULT" : "PENDING"))}</span></div>
                  <h3>{documentPassed ? `${Number(documentValidationRow?.Documents ?? 0).toLocaleString()} document(s) ready` : processingResults ? "Review required" : "Waiting for processing"}</h3>
                  <p>{documentValidationRow ? `${Number(documentValidationRow.SourceLines ?? 0).toLocaleString()} source lines · ${Number(documentValidationRow.OdooLines ?? 0).toLocaleString()} Odoo lines · ${Number(documentValidationRow.InvalidLines ?? 0).toLocaleString()} invalid lines` : "The document validation summary will appear here after processing."}</p>
                </div>
              </article>
              <article className={`validation-message-card ${linePassed ? "passed" : processingResults ? "warning" : "pending"}`}>
                <div className="validation-message-icon">{linePassed ? <CheckCircle2 size={24} /> : processingResults ? <AlertCircle size={24} /> : <ListChecks size={24} />}</div>
                <div className="validation-message-content">
                  <div className="validation-message-top"><strong>Line Validation</strong><span className="validation-pill">{String(lineValidationRow?.LineValidationStatus ?? (uploadCompleted ? "NO RESULT" : "PENDING"))}</span></div>
                  <h3>{linePassed ? `${Number(lineValidationRow?.SalesRows ?? 0).toLocaleString()} valid sales rows` : processingResults ? "Review required" : "Waiting for processing"}</h3>
                  <p>{lineValidationRow ? `${Number(lineValidationRow.Documents ?? 0).toLocaleString()} document(s) · ${Number(lineValidationRow.DistinctItemCodes ?? 0).toLocaleString()} distinct item codes · ${Number(lineValidationRow.AdjustedQtyEA ?? 0).toLocaleString()} adjusted quantity` : "The line validation summary will appear here after processing."}</p>
                </div>
              </article>
            </div>
          </section>

          <section className="results-panel stride-results-panel">
            <div className="results-heading">
              <div><h2>Processing Results</h2><p>Review validation details and inspect the final Odoo records.</p></div>
              <button className="secondary-button" disabled={!processingResults?.odooFile.length}>
                <Download size={16} /> Export Odoo File
              </button>
            </div>
            <div className="results-tabs">
              {resultTabConfig.map((tab) => {
                const count = processingResults?.[tab.id].length ?? 0;
                return <button key={tab.id} className={`result-tab ${activeResultTab === tab.id ? "selected" : ""}`} onClick={() => setActiveResultTab(tab.id)} disabled={!processingResults}>{tab.label}<span>{count.toLocaleString()}</span></button>;
              })}
            </div>
            <div className="result-toolbar">
              <div className="search-input"><Search size={16} /><input value={resultSearch} onChange={(event) => setResultSearch(event.target.value)} placeholder="Search this result set..." disabled={!processingResults} /></div>
              <span className="result-count-label">{filteredResultRows.length.toLocaleString()} records</span>
            </div>
            {filteredResultRows.length > 0 ? (
              <div className="results-table-wrapper"><table className="results-table"><thead><tr>{Object.keys(filteredResultRows[0]).map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{filteredResultRows.map((row, rowIndex) => <tr key={rowIndex}>{Object.keys(filteredResultRows[0]).map((column) => <td key={column}>{row[column] == null ? "—" : typeof row[column] === "object" ? JSON.stringify(row[column]) : String(row[column])}</td>)}</tr>)}</tbody></table></div>
            ) : (
              <div className="empty-results"><div className="empty-results-icon"><FileCheck size={29} /></div><h3>{processingResults ? "No records found" : "No processing results yet"}</h3><p>{processingResults ? "There are no matching records in this result set." : "Upload a Sales Register and run the validation process. Your five SQL result sets will appear here."}</p></div>
            )}
            <div className="results-footer"><span>Showing {filteredResultRows.length.toLocaleString()} of {currentResultRows.length.toLocaleString()} records</span><div className="pagination"><button disabled>Previous</button><button disabled>Next</button></div></div>
          </section>
        </main>

        <aside className="stride-process-card">
          <div className="stride-process-card-header"><div><span className="stride-eyebrow">WORKFLOW MONITOR</span><h2>7-Step Process</h2><p>Live status of the Sales Register pipeline.</p></div><div className={`workflow-state ${isProcessingComplete ? "complete" : "waiting"}`}>{isProcessingComplete ? <CheckCircle2 size={17} /> : <Clock3 size={17} />}</div></div>
          <div className="workflow-progress"><div className="workflow-progress-label"><strong>{processSteps.filter((step) => step.done).length} of 7 completed</strong><span>{Math.round((processSteps.filter((step) => step.done).length / 7) * 100)}%</span></div><div className="workflow-progress-track"><div style={{ width: `${(processSteps.filter((step) => step.done).length / 7) * 100}%` }} /></div></div>
          <ol className="stride-step-list">{processSteps.map((step, index) => <li className={step.done ? "done" : "pending"} key={step.title}><div className="stride-step-marker">{step.done ? <CheckCircle2 size={17} /> : <span>{index + 1}</span>}</div><div className="stride-step-copy"><strong>{step.title}</strong><span>{step.detail}</span></div><span className="stride-step-status">{step.done ? "Completed" : "Pending"}</span></li>)}</ol>
          <div className="workflow-engine-note"><Database size={16} /><span>Powered by the existing SQL validation engine</span></div>
        </aside>
      </div>

      {/* CONFIRMATION MODAL */}
      {showUploadConfirmation && (
        <div className="confirmation-overlay">
          <div
            className="confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-confirmation-title"
          >
            <div className="confirmation-icon">
              <AlertTriangle size={28} />
            </div>

            <button
              type="button"
              className="confirmation-close"
              onClick={() => setShowUploadConfirmation(false)}
              disabled={isUploading}
              aria-label="Close confirmation"
            >
              <X size={18} />
            </button>

            <h2 id="upload-confirmation-title">
              Start a New Processing Run?
            </h2>

            <p>
              This operation will clear the existing Sales Register
              staging and working tables before importing the selected CSV.
            </p>

            <p className="confirmation-warning">
              Existing processing data will be replaced if the
              transaction commits successfully.
            </p>

            <div className="confirmation-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowUploadConfirmation(false)}
                disabled={isUploading}
              >
                Cancel
              </button>

              <button
                type="button"
                className="process-button"
                onClick={handleStartUpload}
                disabled={isUploading}
              >
                <RefreshCw
                  size={16}
                  className={isUploading ? "spin" : ""}
                />

                {isUploading ? "Uploading..." : "Confirm & Upload"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SalesRegisterView;
