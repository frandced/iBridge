import "./SalesRegisterView.css";
import { useRef, useState } from "react";
import {
  UploadCloud,
  FileSpreadsheet,
  FileCheck,
  Download,
  Search,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Database,
  PackageCheck,
  ListChecks,
} from "lucide-react";

const API_URL = "http://localhost:3001/api/sales-register";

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
  workingSalesRegister: SqlRow[];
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

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [resultSearch, setResultSearch] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resultTabConfig = [
  { id: "documentValidation", label: "Document Validation" },
  { id: "lineValidation", label: "Line Validation" },
  { id: "excludedItems", label: "Excluded Items" },
  { id: "blockingLines", label: "Blocking Lines" },
  { id: "workingSalesRegister", label: "Working Sales Register" },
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
const canExportOdooFile = Boolean(
  processingResults && documentPassed && linePassed && processingResults.odooFile.length > 0
);

const handleExportOdooFile = () => {
  if (!canExportOdooFile || !processingResults?.odooFile.length) {
    setShowReviewModal(true);
    return;
  }

  const columns = Object.keys(processingResults.odooFile[0]);
  const escapeXml = (value: unknown) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");

  const headerRow = `<Row>${columns.map((column) => `<Cell><Data ss:Type="String">${escapeXml(column)}</Data></Cell>`).join("")}</Row>`;
  const dataRows = processingResults.odooFile.map((row) =>
    `<Row>${columns.map((column) => {
      const value = row[column];
      const isNumber = typeof value === "number" && Number.isFinite(value);
      return `<Cell><Data ss:Type="${isNumber ? "Number" : "String"}">${escapeXml(value)}</Data></Cell>`;
    }).join("")}</Row>`
  ).join("");

  // Excel-compatible SpreadsheetML workbook; no additional package required.
  const workbook = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Odoo Sales Order Load"><Table>${headerRow}${dataRows}</Table></Worksheet></Workbook>`;
  const blob = new Blob([workbook], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const baseName = (uploadCompleted?.filename || "SalesRegister").replace(/\.csv$/i, "");
  link.href = url;
  link.download = `${baseName}_Odoo_Load.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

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

  // One-click process: preview/validate first, then upload and run SQL processing.
  const handleProcessSalesRegister = async () => {
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setFileError("");
    setUploadResult(null);
    setUploadCompleted(null);
    setProcessingResults(null);
    setShowSuccessModal(false);

    try {
      const previewForm = new FormData();
      previewForm.append("file", selectedFile);

      const previewResponse = await fetch(`${API_URL}/preview`, {
        method: "POST",
        body: previewForm,
      });
      const previewResult = await previewResponse.json();

      if (!previewResponse.ok || !previewResult.success) {
        throw new Error(previewResult.message || "CSV validation failed. Processing was not started.");
      }

      // Validation passed. Continue automatically to the existing upload pipeline.
      const uploadForm = new FormData();
      uploadForm.append("file", selectedFile);
      uploadForm.append("confirmReset", "true");

      const uploadResponse = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: uploadForm,
      });
      const uploadResultData = await uploadResponse.json();

      if (!uploadResponse.ok || !uploadResultData.success) {
        throw new Error(uploadResultData.message || "Sales Register processing failed.");
      }

      setUploadCompleted(uploadResultData);
      setProcessingResults(uploadResultData.processingResults || null);
      setActiveResultTab("documentValidation");
      setShowSuccessModal(true);
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : "Unable to validate and process the Sales Register."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="sales-register-page">
      {/* STRIDE SALES REGISTER PAGE HEADER */}
      <div className="stride-page-hero">
        <div className="stride-hero-copy">
          <div className="page-breadcrumb">
            Lighthouse <ChevronRight size={13} /> Sales Register
          </div>
          <span className="stride-eyebrow">SALES OPERATIONS · DATA INTEGRATION</span>
          <h1>Sales Register Processing</h1>
          <p>Validate sales data, process records, and prepare your Odoo load file.</p>
        </div>
        <div className="stride-hero-mark">
          <PackageCheck size={34} />
          <strong>Data Integration</strong>
          <span>Lighthouse CSV → STRIDE Processing → Odoo ERP</span>
        </div>
      </div>

      {/* MAIN WORKSPACE: UPLOAD, VALIDATION, RESULTS + WORKFLOW */}
      <div className="stride-workspace-grid">
        <main className="stride-main-column">

      {/* UPLOAD AND VALIDATION */}
      <section className={`upload-panel stride-upload-panel ${uploadResult ? "is-validated" : ""}`}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(event) => handleFile(event.target.files?.[0])}
        />

        {!uploadResult ? (
          <>
            <div className="upload-heading">
              <div className="upload-heading-icon"><UploadCloud size={21} /></div>
              <div>
                <h2>Upload Sales Register</h2>
                <p>Select a Lighthouse CSV file to begin.</p>
              </div>
            </div>

            <div
              className={`upload-dropzone ${isDragging ? "dragging" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <div className="excel-icon"><FileSpreadsheet size={27} /></div>
              <h3>Drop your Sales Register file here</h3>
              <p>or choose a CSV file from your computer</p>
              <button className="browse-button" type="button" disabled={isUploading} onClick={() => fileInputRef.current?.click()}>
                Browse files
              </button>
              <span className="upload-hint">CSV format · Maximum 25 MB</span>
            </div>

            {selectedFile && (
              <div className="upload-selected-row">
                <div className="file-icon-small"><FileSpreadsheet size={18} /></div>
                <div className="selected-file-copy">
                  <strong>{selectedFile.name}</strong>
                  <span>{(selectedFile.size / 1024).toFixed(2)} KB · Ready to validate</span>
                </div>
                <button className="text-action" type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Change file</button>
                <button className="process-button" disabled={isUploading} onClick={handleProcessSalesRegister}>
                  <RefreshCw size={15} className={isUploading ? "spin" : ""} />
                  {isUploading ? "Validating & Processing..." : "Process Sales Register"}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="validated-file-layout">
            <div className="validated-file-topline">
              <div className="validated-file-identity">
                <div className="file-icon-small"><FileCheck size={19} /></div>
                <div className="selected-file-copy">
                  <strong>{selectedFile?.name ?? uploadResult.filename ?? "Sales Register CSV"}</strong>
                  <span>{selectedFile ? `${(selectedFile.size / 1024).toFixed(2)} KB` : "CSV file"} · Validation complete</span>
                </div>
              </div>
              <button className="text-action" type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>Replace file</button>
            </div>

            <div className="validation-compact-summary">
              <div className="validation-compact-status">
                <span className="compact-status-icon"><CheckCircle2 size={17} /></span>
                <div><strong>File validation successful</strong><span>Required columns and file structure are valid</span></div>
              </div>
              <div className="validation-compact-metric"><strong>{uploadResult.totalRows?.toLocaleString() ?? "—"}</strong><span>Total rows</span></div>
              <div className="validation-compact-metric"><strong>{uploadResult.totalColumns ?? "—"}</strong><span>Columns detected</span></div>
              <div className="validation-compact-metric"><strong>{uploadResult.validRows?.toLocaleString() ?? uploadResult.sourceRows?.toLocaleString() ?? "—"}</strong><span>Valid sales rows</span></div>
            </div>

            <div className="validated-file-footer">
              <span><CheckCircle2 size={15} /> No database changes have been made yet.</span>
              <button className="process-button" disabled={isUploading} onClick={handleProcessSalesRegister}>
                Continue to Processing <ChevronRight size={16} />
              </button>
            </div>
            {uploadResult.documentFillDown && uploadResult.documentFillDown.totalValuesFilled > 0 && (
              <p className="compact-filldown-note"><CheckCircle2 size={14} /> Document details were carried into {uploadResult.documentFillDown.rowsWithDocumentContext.toLocaleString()} rows.</p>
            )}
          </div>
        )}

        {fileError && <p className="upload-error">{fileError}</p>}
      </section>

      {/* UPLOAD SUCCESS */}
      {uploadCompleted && (
        <div className="upload-success-message">
          <CheckCircle2 size={22} />

          <div>
            <strong>Sales Register processing completed</strong>

            <p>
              Review the Validation Overview below to check whether the documents and sales lines passed validation or require attention.
            </p>
          </div>
        </div>
      )}

      {/* VALIDATION STATUS + RESULTS */}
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
              <div><h2>Processing Results</h2><p>Review validation details, all working sales lines, and the final Odoo records.</p></div>
              <button
                className="secondary-button"
                onClick={handleExportOdooFile}
                disabled={!processingResults}
                title={canExportOdooFile ? "Export the validated Odoo file" : "Review validation results before exporting"}
              >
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
              <div className="empty-results"><div className="empty-results-icon"><FileCheck size={29} /></div><h3>{processingResults ? "No records found" : "No processing results yet"}</h3><p>{processingResults ? "There are no matching records in this result set." : "Upload a Sales Register and run the validation process. Your processing results and working sales register will appear here."}</p></div>
            )}
            <div className="results-footer"><span>Showing {filteredResultRows.length.toLocaleString()} of {currentResultRows.length.toLocaleString()} records</span><div className="pagination"><button disabled>Previous</button><button disabled>Next</button></div></div>
          </section>
        </main>

        <aside className="stride-workflow-column">
          <div className="stride-integration-card">
            <div className="stride-integration-icon"><PackageCheck size={25} /></div>
            <div><strong>Data Integration</strong><span>Lighthouse CSV → STRIDE Processing → Odoo ERP</span></div>
          </div>
          <section className="stride-process-card">
          <div className="stride-process-card-header"><div><span className="stride-eyebrow">WORKFLOW MONITOR</span><h2>7-Step Process</h2><p>Live status of the Sales Register pipeline.</p></div><div className={`workflow-state ${isProcessingComplete ? "complete" : "waiting"}`}>{isProcessingComplete ? <CheckCircle2 size={17} /> : <Clock3 size={17} />}</div></div>
          <div className="workflow-progress"><div className="workflow-progress-label"><strong>{processSteps.filter((step) => step.done).length} of 7 completed</strong><span>{Math.round((processSteps.filter((step) => step.done).length / 7) * 100)}%</span></div><div className="workflow-progress-track"><div style={{ width: `${(processSteps.filter((step) => step.done).length / 7) * 100}%` }} /></div></div>
          <ol className="stride-step-list">{processSteps.map((step, index) => <li className={step.done ? "done" : "pending"} key={step.title}><div className="stride-step-marker">{step.done ? <CheckCircle2 size={17} /> : <span>{index + 1}</span>}</div><div className="stride-step-copy"><strong>{step.title}</strong><span>{step.detail}</span></div><span className="stride-step-status">{step.done ? "Completed" : "Pending"}</span></li>)}</ol>
          <div className="workflow-engine-note"><Database size={16} /><span>Powered by the existing SQL validation engine</span></div>
          </section>
        </aside>
      </div>

      {/* SUCCESS POPUP */}
      {showSuccessModal && uploadCompleted && (
        <div className="confirmation-overlay" role="presentation">
          <div
            className="success-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sales-register-success-title"
          >
            <div className="success-modal-icon">
              <CheckCircle2 size={34} />
            </div>
            <h2 id="sales-register-success-title">Sales Register processing completed</h2>
            <p>
              The file was uploaded and the processing pipeline has finished. Please review the validation results below.
              Any section marked <strong>Review required</strong> needs attention before the Sales Register can proceed.
            </p>
            <div className="success-modal-details">
              <div>
                <span>File</span>
                <strong>{uploadCompleted.filename || "Sales Register CSV"}</strong>
              </div>
              <div>
                <span>Imported records</span>
                <strong>{uploadCompleted.importedRows?.toLocaleString() ?? "—"}</strong>
              </div>
              {uploadCompleted.destination && (
                <div>
                  <span>Destination</span>
                  <strong>{uploadCompleted.destination}</strong>
                </div>
              )}
            </div>
            <button
              type="button"
              className="process-button"
              onClick={() => setShowSuccessModal(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showReviewModal && (
        <div className="confirmation-overlay" role="presentation">
          <div className="success-modal" role="dialog" aria-modal="true" aria-labelledby="sales-register-review-title">
            <div className="success-modal-icon" style={{ color: "#d69e00" }}>
              <AlertCircle size={34} />
            </div>
            <h2 id="sales-register-review-title">Review required</h2>
            <p>Please resolve the validation issues before exporting the Odoo file.</p>
            <button type="button" className="process-button" onClick={() => setShowReviewModal(false)}>
              Review Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SalesRegisterView;
