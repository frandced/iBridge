
import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Database,
  Download,
  FileCheck,
  FileSpreadsheet,
  ListChecks,
  LoaderCircle,
  PackageCheck,
  RefreshCw,
  Search,
  UploadCloud,
  X,
} from "lucide-react";

const API_URL = "http://localhost:3001/api/sales-register";
const MAX_FILE_SIZE = 25 * 1024 * 1024;

type SqlRow = Record<string, unknown>;

interface DocumentFillDownSummary {
  documentHeadersFound: number;
  rowsWithDocumentContext: number;
  rowsWithoutDocumentContext: number;
  filledCounts: Record<string, number>;
  totalValuesFilled: number;
}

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

type ResultTab = keyof ProcessingResults;

const resultTabs: { id: ResultTab; label: string }[] = [
  { id: "documentValidation", label: "Document Validation" },
  { id: "lineValidation", label: "Line Validation" },
  { id: "excludedItems", label: "Excluded Items" },
  { id: "blockingLines", label: "Blocking Lines" },
  { id: "workingSalesRegister", label: "Work Register" },
  { id: "odooFile", label: "Final Odoo File" },
];

const procedureNames = [
  "dbo.sp_Repair_LHSalesRegisterItemCodes",
  "dbo.sp_Load_CleansedLHSalesRegister",
  "dbo.sp_Load_wrk_LHSalesRegister",
  "dbo.sp_Match_LHSalesRegisterSRV",
  "dbo.sp_GenerateLHSalesRegisterOdooLoad",
];

const workflowDefinitions = [
  {
    title: "Upload Sales Register",
    detail: "CSV file received",
    procedure: null,
  },
  {
    title: "Validate CSV",
    detail: "Required columns and rows checked",
    procedure: null,
  },
  {
    title: "Repair Item Codes",
    detail: "Normalize item code references",
    procedure: procedureNames[0],
  },
  {
    title: "Load Cleansed Records",
    detail: "Move validated rows to cleansed data",
    procedure: procedureNames[1],
  },
  {
    title: "Load Working Records",
    detail: "Prepare working sales register",
    procedure: procedureNames[2],
  },
  {
    title: "Match Sales Register",
    detail: "Match records against SRV",
    procedure: procedureNames[3],
  },
  {
    title: "Generate Odoo Load File",
    detail: "Build final Odoo-ready output",
    procedure: procedureNames[4],
  },
];

function getStatus(value: unknown) {
  return String(value ?? "").trim().toUpperCase();
}

function formatNumber(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number.toLocaleString() : "0";
}

function getRowStatus(row: SqlRow | undefined, key: string) {
  return getStatus(row?.[key]);
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "An unexpected error occurred.";
}

function SalesRegister() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [csvValidated, setCsvValidated] = useState(false);
  const [fileError, setFileError] = useState("");
  const [uploadCompleted, setUploadCompleted] =
    useState<UploadResult | null>(null);

  const [processingResults, setProcessingResults] =
    useState<ProcessingResults | null>(null);

  const [activeResultTab, setActiveResultTab] =
    useState<ResultTab>("documentValidation");

  const [resultSearch, setResultSearch] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const documentRow = processingResults?.documentValidation?.[0];
  const lineRow = processingResults?.lineValidation?.[0];

  const documentStatus = getRowStatus(
    documentRow,
    "DocumentValidationStatus"
  );

  const lineStatus = getRowStatus(
    lineRow,
    "LineValidationStatus"
  );

  const documentPassed = documentStatus.startsWith("PASS");
  const linePassed = lineStatus.startsWith("PASS");

  const hasBlockingLines =
    (processingResults?.blockingLines?.length ?? 0) > 0;

  const canExportOdooFile = Boolean(
    processingResults &&
      documentPassed &&
      linePassed &&
      !hasBlockingLines &&
      processingResults.odooFile.length > 0
  );

  const currentRows = processingResults?.[activeResultTab] ?? [];

  const filteredRows = useMemo(() => {
    const search = resultSearch.trim().toLowerCase();

    if (!search) return currentRows;

    return currentRows.filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? "").toLowerCase().includes(search)
      )
    );
  }, [currentRows, resultSearch]);

  const processingLog = uploadCompleted?.processingLog ?? [];

  const getProcedureState = (procedure: string | null) => {
    if (!procedure) return "pending";

    const log = processingLog.find(
      (item) => item.procedure === procedure
    );

    if (!log) return "pending";

    const status = getStatus(log.status);

    if (
      ["COMPLETED", "COMPLETE", "SUCCESS", "SUCCESSFUL", "SUCCEEDED", "DONE", "OK"].includes(status)
    ) {
      return "done";
    }

    if (
      status === "FAILED" ||
      status === "ERROR"
    ) {
      return "error";
    }

    return "pending";
  };

  const workflowSteps = workflowDefinitions.map((step, index) => {
    let state = getProcedureState(step.procedure);

    if (index === 0) {
      state = uploadCompleted ? "done" : "pending";
    } else if (index === 1) {
      state = csvValidated ? "done" : "pending";
    } else if (index === 6) {
      const generatedRows = processingResults?.odooFile?.length ?? 0;
      const validationPassed =
        documentPassed &&
        linePassed &&
        !hasBlockingLines &&
        generatedRows > 0;

      if (!processingResults) {
        state = getProcedureState(step.procedure);
      } else {
        // Only show the final step as completed when the output is generated
        // AND all required validations pass with no blocking lines.
        state = validationPassed ? "done" : "error";
      }
    }

    return {
      ...step,
      state,
    };
  });

  const completedSteps = workflowSteps.filter(
    (step) => step.state === "done"
  ).length;

  const workflowHasError = workflowSteps.some(
    (step) => step.state === "error"
  );

  const handleFile = (file?: File) => {
    if (!file) return;

    setFileError("");

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setSelectedFile(null);
      setFileError("Invalid file format. Please select a CSV file.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setFileError("File exceeds the maximum allowed size of 25 MB.");
      return;
    }

    setSelectedFile(file);
    setCsvValidated(false);
    setUploadCompleted(null);
    setProcessingResults(null);
    setResultSearch("");
    setActiveResultTab("documentValidation");
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files[0]);
  };

  // ONE-CLICK PROCESS:
  // 1. Preview and validate the CSV.
  // 2. Automatically upload the CSV.
  // 3. Execute the existing SQL processing pipeline.
  // 4. Display the validation results.
  const handleProcessSalesRegister = async () => {
    if (!selectedFile || isProcessing) return;

    setIsProcessing(true);
    setCsvValidated(false);
    setFileError("");
    setUploadCompleted(null);
    setProcessingResults(null);
    setShowSuccessModal(false);

    try {
      // STEP 1: Preview CSV
      const previewForm = new FormData();
      previewForm.append("file", selectedFile);

      const previewResponse = await fetch(`${API_URL}/preview`, {
        method: "POST",
        body: previewForm,
      });

      const previewResult = await previewResponse.json();

      if (!previewResponse.ok || !previewResult.success) {
        throw new Error(
          previewResult.message ||
            "CSV validation failed. Processing was not started."
        );
      }

      setCsvValidated(true);

      // STEP 2: Upload and execute processing pipeline
      const uploadForm = new FormData();
      uploadForm.append("file", selectedFile);
      uploadForm.append("confirmReset", "true");

      const uploadResponse = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: uploadForm,
      });

      const uploadResult: UploadResult =
        await uploadResponse.json();

      if (!uploadResponse.ok || !uploadResult.success) {
        throw new Error(
          uploadResult.message || "Sales Register processing failed."
        );
      }

      // STEP 3: Store actual processing results
      setUploadCompleted(uploadResult);
      setProcessingResults(uploadResult.processingResults ?? null);
      setActiveResultTab("documentValidation");
      setResultSearch("");
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setShowSuccessModal(true);
    } catch (error) {
      setFileError(getErrorMessage(error));
    } finally {
      setIsProcessing(false);
    }
  };

  // EXPORT FINAL ODOO FILE AS A REAL .XLSX WORKBOOK
  const handleExportOdooFile = () => {
    if (!canExportOdooFile || !processingResults) return;

    const rows = processingResults.odooFile;
    if (rows.length === 0) return;

    // Convert SQL values into worksheet-safe values.
    const worksheetRows = rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
          key,
          value !== null && typeof value === "object"
            ? JSON.stringify(value)
            : value ?? "",
        ])
      )
    );

    const worksheet = XLSX.utils.json_to_sheet(worksheetRows);
    const workbook = XLSX.utils.book_new();

    // Make the header row visible and freeze it while scrolling.
    worksheet["!autofilter"] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: {
          r: worksheetRows.length,
          c: Object.keys(worksheetRows[0]).length - 1,
        },
      }),
    };
    worksheet["!freeze"] = {
      xSplit: 0,
      ySplit: 1,
      topLeftCell: "A2",
      activePane: "bottomLeft",
      state: "frozen",
    };

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Odoo Sales Order Load"
    );

    const baseName = (
      uploadCompleted?.filename || "SalesRegister"
    ).replace(/\\.csv$/i, "");

    XLSX.writeFile(workbook, `${baseName}_Odoo_Load.xlsx`, {
      compression: true,
    });
  };

  const getValidationCardState = (
    hasResults: boolean,
    passed: boolean
  ) => {
    if (!hasResults) return "pending";
    return passed ? "passed" : "warning";
  };

  const documentCardState = getValidationCardState(
    Boolean(documentRow),
    documentPassed
  );

  const lineCardState = getValidationCardState(
    Boolean(lineRow),
    linePassed
  );

  return (
    <div className="sr-page box-border min-h-screen w-full min-w-0 space-y-4 bg-gradient-to-br from-[#F4F8FC] via-[#F7FAFD] to-[#EAF2F8] p-2 text-slate-800 sm:p-3 xl:space-y-5 xl:p-4">

      <style>{`
        /* Compact laptop treatment: applies to the 14-inch-sized viewport,
           while the 24-inch layout keeps the regular sizing. */
        @media screen and (max-width: 1600px), screen and (max-height: 820px) {
          .sr-page {
            width: calc(100% + 48px) !important;
            max-width: calc(100% + 48px) !important;
            margin-left: -24px !important;
            gap: 12px !important;
            padding: 8px !important;
          }

          /* Keep the page compact, but give the header near-desktop proportions. */
          .sr-hero {
            padding: 21px 26px !important;
            border-radius: 20px !important;
            min-height: 0 !important;
          }
          .sr-hero .sr-hero-breadcrumb {
            margin-bottom: 12px !important;
            gap: 8px !important;
            font-size: 12px !important;
            line-height: 1.35 !important;
          }
          .sr-hero .sr-hero-content {
            gap: 16px 24px !important;
            align-items: center !important;
          }
          .sr-hero .sr-hero-copy {
            min-width: 0 !important;
          }
          .sr-hero .sr-hero-kicker {
            display: block !important;
            font-size: 12px !important;
            letter-spacing: 0.18em !important;
            line-height: 1.4 !important;
          }
          .sr-hero .sr-hero-title,
          .sr-hero h1 {
            margin-top: 7px !important;
            font-size: 28px !important;
            line-height: 1.16 !important;
            letter-spacing: -0.025em !important;
          }
          .sr-hero .sr-hero-description {
            margin-top: 8px !important;
            font-size: 13px !important;
            line-height: 1.45 !important;
          }
          .sr-hero .sr-hero-meta {
            flex: 0 0 auto !important;
            gap: 12px !important;
            padding: 16px 20px !important;
            border-radius: 13px !important;
          }
          .sr-hero .sr-hero-meta-icon {
            width: 36px !important;
            height: 36px !important;
            flex: 0 0 36px !important;
          }
          .sr-hero .sr-hero-meta-title {
            font-size: 14px !important;
            line-height: 1.35 !important;
          }
          .sr-hero .sr-hero-meta-subtitle {
            margin-top: 4px !important;
            font-size: 12px !important;
            line-height: 1.4 !important;
            white-space: nowrap !important;
          }
          .sr-hero p {
            line-height: 1.4 !important;
          }
          .sr-hero span {
            font-size: inherit !important;
          }

          .sr-page main {
            gap: 13px !important;
          }
          .sr-upload-panel {
            padding: 13px !important;
            border-radius: 16px !important;
          }
          .sr-upload-panel h2,
          .sr-validation-overview h2 {
            font-size: 14px !important;
            line-height: 1.25 !important;
          }
          .sr-upload-panel p,
          .sr-validation-overview > div p {
            font-size: 11px !important;
            line-height: 1.4 !important;
          }
          .sr-dropzone {
            padding: 10px 12px !important;
            border-radius: 12px !important;
          }
          .sr-dropzone h3 {
            font-size: 12px !important;
          }
          .sr-dropzone p {
            font-size: 10px !important;
          }
          .sr-dropzone button {
            margin-top: 8px !important;
            padding: 7px 13px !important;
            font-size: 11px !important;
          }

          .sr-validation-overview {
            gap: 10px !important;
          }
          .sr-validation-card {
            padding: 11px !important;
            border-radius: 13px !important;
          }
          .sr-validation-card h3 {
            font-size: 12px !important;
            line-height: 1.3 !important;
          }
          .sr-validation-card p {
            margin-top: 5px !important;
            font-size: 10px !important;
            line-height: 1.45 !important;
          }
          .sr-validation-card > div > div:first-child > div:first-child > div {
            padding: 7px !important;
          }
          .sr-validation-card svg {
            width: 20px !important;
            height: 20px !important;
          }

          .sr-results-panel {
            border-radius: 15px !important;
          }
          .sr-results-header {
            gap: 8px !important;
            padding: 9px 13px !important;
          }
          .sr-results-header h2 {
            font-size: 13px !important;
            line-height: 1.25 !important;
          }
          .sr-results-header p {
            margin-top: 3px !important;
            font-size: 10px !important;
            line-height: 1.35 !important;
          }
          .sr-results-header button {
            padding: 6px 9px !important;
            font-size: 10px !important;
          }
          .sr-results-header button svg {
            width: 13px !important;
            height: 13px !important;
          }

          .sr-result-tabs {
            flex-wrap: nowrap !important;
            gap: 0 !important;
            overflow-x: auto !important;
            overscroll-behavior-x: contain;
            scrollbar-width: thin;
          }
          .sr-result-tab {
            flex: 0 0 auto !important;
            gap: 5px !important;
            padding: 7px 8px !important;
            font-size: 10px !important;
            line-height: 1.2 !important;
            white-space: nowrap !important;
          }
          .sr-result-tab span {
            min-width: 16px !important;
            padding: 1px 4px !important;
            font-size: 9px !important;
          }

          .sr-search-row {
            gap: 7px !important;
            padding: 9px 11px !important;
          }
          .sr-search-row input,
          .sr-search-row span {
            font-size: 10px !important;
          }
          .sr-results-panel table {
            font-size: 10px !important;
          }
          .sr-results-panel thead th {
            padding: 7px 9px !important;
            font-size: 9px !important;
            line-height: 1.3 !important;
          }
          .sr-results-panel tbody td {
            padding: 7px 9px !important;
            font-size: 10px !important;
            line-height: 1.35 !important;
          }
          .sr-results-panel > div:last-child {
            padding: 8px 11px !important;
            font-size: 10px !important;
          }
          .sr-workflow-panel {
            gap: 10px !important;
          }
          .sr-workflow-panel > section > div:last-child {
            padding: 11px !important;
          }
          .sr-workflow-panel .sr-workflow-step {
            min-height: 55px !important;
            gap: 8px !important;
          }
          .sr-workflow-panel .sr-workflow-step > div:nth-child(2) {
            width: 29px !important;
            height: 29px !important;
          }
          .sr-workflow-panel .sr-workflow-step > div:nth-child(3) {
            padding-bottom: 12px !important;
            padding-top: 3px !important;
          }
          .sr-workflow-panel .sr-workflow-step p:first-child {
            font-size: 10px !important;
            line-height: 1.3 !important;
          }
          .sr-workflow-panel .sr-workflow-step p:nth-child(2),
          .sr-workflow-panel .sr-workflow-step p:nth-child(3) {
            font-size: 9px !important;
            line-height: 1.35 !important;
          }

          .sr-success-dialog {
            max-width: 340px !important;
            padding: 15px !important;
          }
          .sr-success-dialog h2 {
            font-size: 17px !important;
          }
          .sr-success-dialog p {
            font-size: 11px !important;
            line-height: 1.45 !important;
          }
          .sr-success-dialog button {
            padding: 8px 12px !important;
            font-size: 11px !important;
          }
        }

        @media screen and (max-width: 900px) {
          .sr-hero .sr-hero-content {
            align-items: flex-start !important;
          }
          .sr-hero .sr-hero-meta {
            padding: 12px 15px !important;
          }
          .sr-hero .sr-hero-title,
          .sr-hero h1 {
            font-size: 24px !important;
          }
        }

        @media screen and (max-width: 1100px) {
          .sr-page {
            width: 100% !important;
            max-width: 100% !important;
            margin-left: 0 !important;
            padding-left: 6px !important;
            padding-right: 6px !important;
          }
        }

        /* On short laptop viewports, keep the workflow readable and avoid
           wasting vertical space in the header and timeline. */
        @media screen and (max-height: 760px) {
          .sr-page { gap: 10px !important; }
          .sr-hero { padding-top: 12px !important; padding-bottom: 12px !important; }
          .sr-workflow-panel .sr-workflow-step { min-height: 49px !important; }
          .sr-workflow-panel .sr-workflow-step > div:nth-child(3) { padding-bottom: 8px !important; }
          .sr-success-dialog { max-height: calc(100vh - 24px); overflow-y: auto; }
        }
      `}</style>


      {/* PAGE HEADER */}
      <section className="sr-hero relative overflow-hidden rounded-[20px] bg-gradient-to-r from-[#071B3A] via-[#0B3670] to-[#0878C9] p-4 text-white shadow-[0_14px_34px_rgba(4,31,61,0.17)] sm:rounded-[22px] sm:p-5 xl:p-6 2xl:rounded-[26px] 2xl:p-8">
        <div className="absolute -right-16 -top-28 h-80 w-80 rounded-full border-[42px] border-white/[0.07] after:absolute after:inset-7 after:rounded-full after:border after:border-cyan-200/10" />

        <div className="relative z-10">
          <div className="sr-hero-breadcrumb mb-3 flex items-center gap-2 text-xs text-blue-100">
            Lighthouse
            <ChevronRight size={13} />
            Sales Register
          </div>

          <div className="sr-hero-content flex flex-wrap items-center justify-between gap-5">
            <div className="sr-hero-copy">
              <span className="sr-hero-kicker text-xs font-bold tracking-[0.2em] text-cyan-200">
                SALES OPERATIONS · DATA INTEGRATION
              </span>

              <h1 className="sr-hero-title mt-1 text-lg font-bold sm:text-xl xl:text-xl 2xl:mt-2 2xl:text-3xl">
                Sales Register Processing
              </h1>

              <p className="sr-hero-description mt-1 max-w-xl text-[11px] leading-5 text-blue-100 sm:text-xs xl:text-xs 2xl:mt-2 2xl:text-sm">
                Validate sales data, process records, and prepare your Odoo load file.
              </p>
            </div>

            <div className="sr-hero-meta flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur">
              <PackageCheck className="sr-hero-meta-icon text-sky-200" size={32} />
              <div>
                <p className="sr-hero-meta-title font-semibold">Data Integration</p>
                <p className="sr-hero-meta-subtitle text-xs text-blue-100">
                  Lighthouse → iBRIDGE → Odoo ERP
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN LAYOUT */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_260px] xl:gap-4 xl:grid-cols-[minmax(0,1fr)_280px] 2xl:grid-cols-[minmax(0,1fr)_320px]">

        {/* LEFT CONTENT */}
        <main className="min-w-0 space-y-4 xl:space-y-5">

          {/* FILE UPLOAD */}
          <section className="sr-upload-panel rounded-2xl border border-white bg-white/95 p-3 shadow-[0_8px_24px_rgba(19,54,83,0.06)] ring-1 ring-slate-200/70 sm:p-4 xl:rounded-[20px] xl:p-5 2xl:p-6">
            <div className="mb-3 flex items-center gap-2.5 xl:mb-4 xl:gap-3">
              <div className="rounded-xl bg-gradient-to-br from-[#EAF6FB] to-[#DDEFF8] p-2.5 text-[#0B3670] shadow-inner xl:rounded-2xl xl:p-3">
                <FileSpreadsheet size={23} />
              </div>

              <div>
                <h2 className="text-sm font-extrabold tracking-tight text-[#10284C] 2xl:text-base">
                  Upload Sales Register
                </h2>
                <p className="text-xs text-slate-500 2xl:text-sm">
                  Select your Lighthouse CSV file to begin processing.
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) =>
                handleFile(event.target.files?.[0])
              }
            />

            <div
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`sr-dropzone rounded-xl border-2 border-dashed px-3 py-2.5 text-center transition duration-200 sm:px-4 sm:py-3 xl:rounded-2xl xl:py-3.5 ${
                isDragging
                  ? "border-blue-500 bg-blue-50"
                  : "border-blue-200 bg-gradient-to-br from-[#F7FBFF] to-[#EFF6FC] hover:border-[#359BE5] hover:shadow-inner"
              }`}
            >
              <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#E5F4FB] to-[#D7EBF6] text-[#0B3670] shadow-inner">
                <UploadCloud size={19} />
              </div>

              <h3 className="text-xs font-semibold text-slate-800 2xl:text-sm">
                Drop your Sales Register file here
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                or browse for a CSV file on your computer
              </p>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="mt-3 inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-[#0B3670] to-[#0878C9] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(7,81,122,0.18)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_7px_16px_rgba(7,81,122,0.24)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Browse Files
              </button>

              <p className="mt-3 text-xs text-slate-400">
                CSV format · Maximum file size 25 MB
              </p>
            </div>

            {selectedFile && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                <div className="rounded-lg bg-white p-2.5 text-blue-700">
                  <FileSpreadsheet size={22} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {(selectedFile.size / 1024).toFixed(2)} KB · Ready to process
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setFileError("");
                    if (fileInputRef.current) {
                      fileInputRef.current.value = "";
                    }
                  }}
                  disabled={isProcessing}
                  className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-500"
                  title="Remove file"
                >
                  <X size={18} />
                </button>

                <button
                  type="button"
                  onClick={handleProcessSalesRegister}
                  disabled={isProcessing}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0B3670] to-[#0878C9] px-4 py-2.5 text-xs font-bold text-white shadow-[0_9px_20px_rgba(7,81,122,0.24)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_13px_26px_rgba(7,81,122,0.30)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isProcessing ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <RefreshCw size={16} />
                      Process Sales Register
                    </>
                  )}
                </button>
              </div>
            )}

            {isProcessing && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                <LoaderCircle size={19} className="animate-spin" />
                <div>
                  <p className="font-semibold">
                    Sales Register processing in progress
                  </p>
                  <p className="mt-0.5 text-xs text-blue-600">
                    Validating the CSV and executing the processing pipeline. Please do not close this page.
                  </p>
                </div>
              </div>
            )}

            {fileError && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">Processing issue</p>
                  <p className="mt-1">{fileError}</p>
                </div>
              </div>
            )}

            {uploadCompleted && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Processing request completed
                  </p>
                  <p className="mt-1">
                    {uploadCompleted.message}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* VALIDATION OVERVIEW */}
          <section className="sr-validation-overview space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-[#10284C] 2xl:text-lg">
                  Validation Overview
                </h2>
                <p className="text-xs text-slate-500 2xl:text-sm">
                  Document and sales-line validation results.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Clock3 size={15} />
                {uploadCompleted
                  ? "Latest run completed"
                  : "Awaiting processing"}
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2 xl:gap-4">

              {/* DOCUMENT VALIDATION */}
              <article
                className={`sr-validation-card rounded-xl border p-3.5 transition sm:p-4 xl:rounded-2xl xl:p-5 ${
                  documentCardState === "passed"
                    ? "border-emerald-200 bg-emerald-50/60"
                    : documentCardState === "warning"
                    ? "border-orange-200 bg-orange-50/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-3 xl:gap-4">
                  <div
                    className={`rounded-lg p-2.5 xl:rounded-xl xl:p-3 ${
                      documentCardState === "passed"
                        ? "bg-emerald-100 text-emerald-600"
                        : documentCardState === "warning"
                        ? "bg-orange-100 text-orange-600"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {documentCardState === "passed" ? (
                      <CheckCircle2 size={25} />
                    ) : (
                      <FileCheck size={25} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold tracking-tight text-[#10284C] 2xl:text-base">
                        Document Validation
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                          documentCardState === "passed"
                            ? "bg-emerald-100 text-emerald-700"
                            : documentCardState === "warning"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {documentStatus || "PENDING"}
                      </span>
                    </div>

                    <p
                      className={`mt-2 text-sm font-semibold ${
                        documentCardState === "passed"
                          ? "text-emerald-700"
                          : documentCardState === "warning"
                          ? "text-orange-700"
                          : "text-slate-500"
                      }`}
                    >
                      {documentCardState === "passed"
                        ? "Validation passed"
                        : documentCardState === "warning"
                        ? "Review required"
                        : "Waiting for processing"}
                    </p>

                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      {documentRow
                        ? `${formatNumber(documentRow.SourceLines)} source lines · ${formatNumber(documentRow.OdooLines)} Odoo lines · ${formatNumber(documentRow.InvalidLines)} invalid lines`
                        : "Document validation results will appear here after processing."}
                    </p>
                  </div>
                </div>
              </article>

              {/* LINE VALIDATION */}
              <article
                className={`sr-validation-card rounded-xl border p-3.5 transition sm:p-4 xl:rounded-2xl xl:p-5 ${
                  lineCardState === "passed"
                    ? "border-emerald-200 bg-emerald-50/60"
                    : lineCardState === "warning"
                    ? "border-orange-200 bg-orange-50/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`rounded-xl p-3 ${
                      lineCardState === "passed"
                        ? "bg-emerald-100 text-emerald-600"
                        : lineCardState === "warning"
                        ? "bg-orange-100 text-orange-600"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {lineCardState === "passed" ? (
                      <CheckCircle2 size={25} />
                    ) : (
                      <ListChecks size={25} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold tracking-tight text-[#10284C] 2xl:text-base">
                        Line Validation
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                          lineCardState === "passed"
                            ? "bg-emerald-100 text-emerald-700"
                            : lineCardState === "warning"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {lineStatus || "PENDING"}
                      </span>
                    </div>

                    <p
                      className={`mt-2 text-sm font-semibold ${
                        lineCardState === "passed"
                          ? "text-emerald-700"
                          : lineCardState === "warning"
                          ? "text-orange-700"
                          : "text-slate-500"
                      }`}
                    >
                      {lineCardState === "passed"
                        ? "Validation passed"
                        : lineCardState === "warning"
                        ? "Review required"
                        : "Waiting for processing"}
                    </p>

                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      {lineRow
                        ? `${formatNumber(lineRow.Documents)} documents · ${formatNumber(lineRow.DistinctItemCodes)} distinct item codes · ${formatNumber(lineRow.AdjustedQtyEA)} adjusted quantity`
                        : "Line validation results will appear here after processing."}
                    </p>
                  </div>
                </div>
              </article>
            </div>

            {/* BLOCKING ERROR NOTICE */}
            {processingResults && hasBlockingLines && (
              <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
                <AlertCircle size={20} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">
                    Export is currently unavailable
                  </p>
                  <p className="mt-1">
                    {formatNumber(processingResults.blockingLines.length)} blocking line(s) require attention before exporting the Odoo file.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* PROCESSING RESULTS */}
          <section className="sr-results-panel min-w-0 overflow-hidden rounded-xl border border-blue-100/80 bg-white shadow-[0_8px_24px_rgba(15,45,75,0.06)] xl:rounded-2xl">
            <div className="sr-results-header flex flex-wrap items-center justify-between gap-4 border-b border-[#0B3670] bg-gradient-to-r from-[#071B3A] via-[#0B3670] to-[#0878C9] px-5 py-4">
              <div>
                <h2 className="text-base font-bold tracking-tight text-white">
                  Processing Results
                </h2>
                <p className="mt-1 text-xs font-medium text-blue-100">
                  Review validation details and inspect the final Odoo records.
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportOdooFile}
                disabled={!canExportOdooFile}
                title={
                  canExportOdooFile
                    ? "Export validated Odoo records"
                    : "Export is disabled until all required validations pass and no blocking lines remain."
                }
                className="inline-flex items-center gap-2 rounded-lg border border-white/35 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/20 disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-white/5 disabled:text-white/45"
              >
                <Download size={16} />
                Export Excel
              </button>
            </div>

            {/* RESULT TABS */}
            <div className="sr-result-tabs flex min-w-0 flex-wrap gap-x-1 gap-y-0 border-b border-slate-200 bg-[#F3F7FB] px-2 pt-1.5 sm:px-3 xl:px-4 xl:pt-2">
              {resultTabs.map((tab) => {
                const count =
                  processingResults?.[tab.id]?.length ?? 0;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveResultTab(tab.id)}
                    disabled={!processingResults}
                    className={`sr-result-tab flex shrink-0 items-center gap-2 rounded-t-lg border-b-[3px] px-2 py-2 text-[10px] font-bold sm:px-2.5 sm:text-[11px] xl:px-3 xl:py-2.5 xl:text-xs 2xl:px-3.5 2xl:py-3 2xl:text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      activeResultTab === tab.id
                        ? "border-[#0878C9] bg-white text-[#0B3670]"
                        : "border-transparent text-slate-700 hover:border-slate-300 hover:bg-white/80 hover:text-[#10284C]"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`min-w-[18px] rounded-full px-1.5 py-0.5 text-center text-[9px] font-bold tabular-nums sm:min-w-[20px] sm:text-[10px] ${
                        activeResultTab === tab.id
                          ? "bg-[#E5EEFF] text-[#0B3670]"
                          : "bg-white text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* SEARCH */}
            <div className="sr-search-row flex flex-wrap items-center justify-between gap-3 border-b border-blue-100/80 bg-[#FBFDFF] p-4">
              <div className="flex w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                <Search size={15} className="text-slate-400" />
                <input
                  value={resultSearch}
                  onChange={(event) =>
                    setResultSearch(event.target.value)
                  }
                  disabled={!processingResults}
                  placeholder="Search result records..."
                  className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                />
              </div>

              <span className="text-xs text-slate-500">
                {filteredRows.length.toLocaleString()} records
              </span>
            </div>

            {/* TABLE */}
            {filteredRows.length > 0 ? (
              <div className="max-h-[460px] overflow-auto xl:max-h-[500px] 2xl:max-h-[560px]">
                <table className="w-full min-w-max border-collapse text-left text-[13px]">
                  <thead className="sticky top-0 z-10 bg-[#EAF0FB]">
                    <tr>
                      {Object.keys(filteredRows[0]).map((column) => (
                        <th
                          key={column}
                          className="whitespace-nowrap border-b border-[#CBD8E6] px-4 py-3.5 text-[12px] font-bold tracking-[0.01em] text-[#10284C]"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRows.map((row, rowIndex) => (
                      <tr
                        key={rowIndex}
                        className={`border-b border-slate-200 transition-colors hover:bg-[#EAF4FC] ${rowIndex % 2 === 0 ? "bg-white" : "bg-[#F8FAFD]"}`}
                      >
                        {Object.keys(filteredRows[0]).map((column) => (
                          <td
                            key={column}
                            className="max-w-xs whitespace-nowrap px-4 py-3 text-[13px] font-medium text-[#334155]"
                          >
                            {row[column] == null
                              ? "—"
                              : typeof row[column] === "object"
                              ? JSON.stringify(row[column])
                              : String(row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-14 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <FileCheck size={27} />
                </div>

                <h3 className="font-semibold text-slate-700">
                  {processingResults
                    ? "No records found"
                    : "No processing results yet"}
                </h3>

                <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-400">
                  {processingResults
                    ? "There are no matching records in this result set."
                    : "Upload your Sales Register CSV and click Process Sales Register. Your processing results will appear here."}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
              <span>
                Showing {filteredRows.length.toLocaleString()} of{" "}
                {currentRows.length.toLocaleString()} records
              </span>
              <span>
                {activeResultTab === "odooFile" && canExportOdooFile
                  ? "Ready for Excel export"
                  : activeResultTab === "odooFile"
                  ? "Export unavailable"
                  : "Processing results"}
              </span>
            </div>
          </section>
        </main>

        {/* RIGHT WORKFLOW PANEL */}
        <aside className="sr-workflow-panel min-w-0 space-y-3 lg:sticky lg:top-3 xl:space-y-4 xl:top-4">


          {/* WORKFLOW MONITOR */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_28px_rgba(19,54,83,0.08)]">

            {/* COMPACT NAVY WORKFLOW HEADER */}
            <div className="flex min-h-[38px] items-center justify-between gap-3 bg-gradient-to-r from-[#071B3A] via-[#0B3670] to-[#0878C9] px-3.5 py-2 text-white">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/10 text-blue-100">
                  <ListChecks size={13} />
                </div>
                <h2 className="truncate text-xs font-bold tracking-wide text-white">
                  7-Step Process
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-blue-100">
                {workflowHasError ? (
                  <AlertCircle size={13} className="text-orange-300" />
                ) : completedSteps === 7 ? (
                  <CheckCircle2 size={13} className="text-emerald-300" />
                ) : (
                  <Clock3 size={13} className="text-blue-200" />
                )}
                <span>{completedSteps}/7</span>
              </div>
            </div>

            <div className="p-4">
            {/* PROGRESS */}
            <div className="mt-3">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  {completedSteps} of 7 completed
                </span>

              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0B3670] via-[#0878C9] to-[#53B6E8] transition-all duration-500"
                  style={{
                    width: `${(completedSteps / 7) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* VERTICAL TIMELINE */}
            <div className="mt-5 xl:mt-6 2xl:mt-7">
              {workflowSteps.map((step, index) => (
                <div
                  key={step.title}
                  className={`sr-workflow-step relative flex min-h-[60px] gap-2.5 xl:min-h-[68px] xl:gap-3 2xl:min-h-[76px] ${
                    index === workflowSteps.length - 1
                      ? "min-h-[34px] 2xl:min-h-[40px]"
                      : ""
                  }`}
                >
                  {/* CONNECTOR */}
                  {index !== workflowSteps.length - 1 && (
                    <div
                      className={`absolute left-[15px] top-[32px] bottom-0 w-[2px] xl:left-[17px] xl:top-[37px] ${
                        step.state === "done"
                          ? "bg-emerald-200"
                          : "bg-slate-200"
                      }`}
                    />
                  )}

                  {/* MARKER */}
                  <div
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full xl:h-9 xl:w-9 border-4 border-white shadow-sm ${
                      step.state === "done"
                        ? "bg-emerald-100 text-emerald-600 ring-2 ring-emerald-50"
                        : step.state === "error"
                        ? "bg-orange-100 text-orange-600 ring-2 ring-orange-50"
                        : "bg-slate-100 text-slate-400 ring-2 ring-slate-50"
                    }`}
                  >
                    {step.state === "done" ? (
                      <CheckCircle2 size={19} />
                    ) : step.state === "error" ? (
                      <AlertCircle size={19} />
                    ) : (
                      <span className="text-xs font-bold">
                        {index + 1}
                      </span>
                    )}
                  </div>

                  {/* STEP DESCRIPTION */}
                  <div className="min-w-0 flex-1 pb-5 pt-1">
                    <p
                      className={`text-xs font-bold ${
                        step.state === "done"
                          ? "text-slate-800"
                          : step.state === "error"
                          ? "text-orange-700"
                          : "text-slate-500"
                      }`}
                    >
                      {step.title}
                    </p>

                    <p className="mt-1 text-[10px] leading-4 text-slate-400">
                      {step.detail}
                    </p>

                    <p
                      className={`mt-1 text-[10px] font-semibold ${
                        step.state === "done"
                          ? "text-emerald-600"
                          : step.state === "error"
                          ? "text-orange-600"
                          : "text-slate-400"
                      }`}
                    >
                      {step.state === "done"
                        ? "Completed"
                        : step.state === "error"
                        ? "Failed"
                        : "Pending"}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* ENGINE NOTE */}
            <div className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-[10px] text-slate-500 xl:mt-3 xl:p-3">
              <Database size={15} className="shrink-0 text-blue-600" />
              Powered by the existing SQL processing engine
            </div>
            </div>
          </section>
        </aside>
      </div>

      {/* SUCCESS MODAL */}
      {showSuccessModal && uploadCompleted && (
        <div className="sr-success-overlay fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-4">
          <div className="sr-success-dialog my-auto w-full max-w-[340px] rounded-xl bg-white p-4 shadow-2xl sm:max-w-[360px] sm:p-5 2xl:max-w-md 2xl:rounded-2xl 2xl:p-7">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 2xl:h-16 2xl:w-16">
              <CheckCircle2 size={27} className="2xl:h-[34px] 2xl:w-[34px]" />
            </div>

            <h2 className="mt-3.5 text-center text-lg font-extrabold tracking-tight text-[#10284C] 2xl:mt-5 2xl:text-xl">
              Processing completed
            </h2>

            <p className="mt-1.5 text-center text-xs leading-5 text-slate-500 2xl:mt-2 2xl:text-sm 2xl:leading-6">
              The Sales Register processing request has finished. Review the validation overview for any issues before exporting.
            </p>

            <div className="mt-4 space-y-2.5 rounded-lg bg-slate-50 p-3 text-[11px] 2xl:mt-5 2xl:space-y-3 2xl:rounded-xl 2xl:p-4 2xl:text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">File</span>
                <strong className="max-w-[190px] truncate text-right text-slate-700 2xl:max-w-[220px]">
                  {uploadCompleted.filename || "Sales Register CSV"}
                </strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Imported records</span>
                <strong className="text-slate-700">
                  {formatNumber(uploadCompleted.importedRows)}
                </strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Document validation</span>
                <strong
                  className={
                    documentPassed
                      ? "text-emerald-600"
                      : "text-orange-600"
                  }
                >
                  {documentStatus || "NO RESULT"}
                </strong>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">Line validation</span>
                <strong
                  className={
                    linePassed
                      ? "text-emerald-600"
                      : "text-orange-600"
                  }
                >
                  {lineStatus || "NO RESULT"}
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSuccessModal(false)}
              className="mt-4 w-full rounded-lg bg-[#0B3670] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#092D5A] 2xl:mt-6 2xl:px-4 2xl:py-3 2xl:text-sm"
            >
              Review Results
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default SalesRegister;
