// Kullanıcının dört Stitch şablonundaki baskı stilleri
export default [
`@page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #FFFFFF;
      color: #0F172A;
      width: 794px;
      height: 1123px;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .page {
      width: 794px;
      height: 1123px;
      padding: 28px 32px 24px 32px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
    }
    /* Header */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 12px;
      border-bottom: 2px solid #0F172A;
      margin-bottom: 16px;
    }
    .header-left {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .badge-primary {
      background: #0F766E;
      color: #FFFFFF;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 3px 7px;
      border-radius: 4px;
    }
    .kurul-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 14px;
      font-weight: 800;
      color: #0F172A;
      letter-spacing: -0.01em;
    }
    .header-sub {
      font-size: 10.5px;
      color: #475569;
      font-weight: 500;
    }
    .header-right {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 3px;
    }
    .model-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 9.5px;
      font-weight: 600;
      color: #0F766E;
      background: #F0FDFA;
      border: 1px solid #CCFBF1;
      padding: 2px 7px;
      border-radius: 4px;
    }
    .page-num {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #64748B;
      font-weight: 500;
    }

    /* Two-column exam grid */
    .columns {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      flex: 1;
      position: relative;
    }
    .columns::after {
      content: '';
      position: absolute;
      left: 50%;
      top: 0;
      bottom: 8px;
      width: 1px;
      background: #E2E8F0;
      transform: translateX(-0.5px);
    }
    .col {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    /* Question Card */
    .q-block {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .q-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
    }
    .q-num {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11px;
      font-weight: 800;
      color: #FFFFFF;
      background: #0F172A;
      padding: 2px 6px;
      border-radius: 3px;
      margin-right: 2px;
    }
    .meta-chip {
      font-size: 9px;
      font-weight: 600;
      color: #334155;
      background: #F1F5F9;
      padding: 2px 5.5px;
      border-radius: 3px;
    }
    .meta-chip.year {
      font-family: 'JetBrains Mono', monospace;
      color: #0F766E;
      background: #F0FDFA;
    }
    .meta-chip.type-oncul {
      color: #3730A3;
      background: #EEF2FF;
    }
    .meta-chip.type-sira {
      color: #0369A1;
      background: #E0F2FE;
    }
    .meta-chip.type-missing {
      color: #B45309;
      background: #FEF3C7;
      border: 1px solid #FDE68A;
    }
    .q-prof {
      font-size: 9px;
      color: #64748B;
      font-weight: 500;
      width: 100%;
      margin-top: 1px;
    }
    .q-stem {
      font-size: 11px;
      line-height: 1.48;
      color: #0F172A;
      font-weight: 500;
    }

    /* Öncül / Sıralama box */
    .oncul-box {
      background: #F8FAFC;
      border-left: 2.5px solid #0F766E;
      padding: 6px 9px;
      border-radius: 0 4px 4px 0;
      display: flex;
      flex-direction: column;
      gap: 3.5px;
    }
    .oncul-item {
      font-size: 10.2px;
      line-height: 1.4;
      color: #1E293B;
      display: flex;
      gap: 6px;
    }
    .oncul-roman {
      font-family: 'JetBrains Mono', monospace;
      font-weight: 600;
      color: #0F766E;
      min-width: 18px;
    }
    .q-question-tail {
      font-size: 10.8px;
      font-weight: 600;
      color: #0F172A;
      line-height: 1.4;
    }

    /* Options */
    .options {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 1px;
    }
    .opt {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      font-size: 10.3px;
      line-height: 1.38;
      color: #1E293B;
    }
    .opt-letter {
      width: 16px;
      height: 16px;
      min-width: 16px;
      border-radius: 50%;
      border: 1px solid #94A3B8;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9px;
      font-weight: 700;
      color: #334155;
      margin-top: 1px;
    }

    /* Klasik / Missing options recall box */
    .recall-box {
      border: 1px dashed #CBD5E1;
      background: #FAFBFD;
      border-radius: 5px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }
    .recall-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 9.2px;
      font-weight: 600;
      color: #B45309;
    }
    .recall-line {
      height: 13px;
      border-bottom: 1px dotted #CBD5E1;
    }

    /* Footer Answer Key */
    .footer {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1.5px solid #0F172A;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .answer-strip {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 5px;
      padding: 7px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .answer-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #0F766E;
      white-space: nowrap;
    }
    .answer-items {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .ans-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #0F172A;
      font-weight: 600;
    }
    .ans-pill span {
      color: #0F766E;
      font-weight: 700;
    }
    .footer-note {
      display: flex;
      justify-content: space-between;
      font-size: 9px;
      color: #64748B;
    }`,
`@page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #FFFFFF;
      color: #0F172A;
      width: 794px;
      height: 1123px;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .page {
      width: 794px;
      height: 1123px;
      padding: 28px 34px 24px 34px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
    }

    /* Header */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 12px;
      border-bottom: 2px solid #0F766E;
      margin-bottom: 16px;
    }
    .header-left {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .badge-primary {
      background: #0F172A;
      color: #FFFFFF;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 3px 7px;
      border-radius: 4px;
    }
    .kurul-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 14px;
      font-weight: 800;
      color: #0F172A;
    }
    .header-sub {
      font-size: 10.5px;
      color: #475569;
      font-weight: 500;
    }
    .header-right {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 3px;
    }
    .model-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 9.5px;
      font-weight: 600;
      color: #0F766E;
      background: #F0FDFA;
      border: 1px solid #CCFBF1;
      padding: 2px 7px;
      border-radius: 4px;
    }
    .page-num {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: #64748B;
    }

    /* Main stacked cards */
    .cards {
      display: flex;
      flex-direction: column;
      gap: 16px;
      flex: 1;
    }
    .q-card {
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #FFFFFF;
    }
    .q-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-bottom: 8px;
      border-bottom: 1px solid #F1F5F9;
    }
    .meta-group {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .q-badge {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11px;
      font-weight: 800;
      color: #FFFFFF;
      background: #0F766E;
      padding: 2px 7px;
      border-radius: 4px;
    }
    .meta-pill {
      font-size: 9.5px;
      font-weight: 600;
      color: #334155;
      background: #F1F5F9;
      padding: 2px 7px;
      border-radius: 4px;
    }
    .meta-pill.mono {
      font-family: 'JetBrains Mono', monospace;
    }
    .status-pill {
      font-size: 9.5px;
      font-weight: 700;
      padding: 2.5px 8px;
      border-radius: 99px;
      white-space: nowrap;
    }
    .status-complete {
      color: #15803D;
      background: #F0FDF4;
      border: 1px solid #BBF7D0;
    }
    .status-partial {
      color: #B45309;
      background: #FFFBEB;
      border: 1px solid #FDE68A;
    }

    .q-stem {
      font-size: 11.2px;
      line-height: 1.5;
      color: #0F172A;
      font-weight: 500;
    }

    /* Detailed Option Analysis Rows */
    .opt-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .opt-row {
      display: grid;
      grid-template-columns: 22px 1fr;
      gap: 8px;
      padding: 6px 9px;
      border-radius: 5px;
      border: 1px solid #F1F5F9;
      background: #FAFBFD;
      align-items: start;
    }
    .opt-row.correct {
      background: #F0FDF4;
      border: 1px solid #86EFAC;
    }
    .opt-row.missing {
      background: #FFFBEB;
      border: 1px dashed #FCD34D;
    }
    .opt-circle {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9.5px;
      font-weight: 700;
      background: #E2E8F0;
      color: #334155;
      margin-top: 1px;
    }
    .opt-row.correct .opt-circle {
      background: #15803D;
      color: #FFFFFF;
    }
    .opt-row.missing .opt-circle {
      background: #FDE68A;
      color: #92400E;
    }
    .opt-content {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .opt-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .opt-text {
      font-size: 10.5px;
      font-weight: 600;
      color: #0F172A;
    }
    .opt-row.missing .opt-text {
      color: #92400E;
      font-style: italic;
      font-weight: 500;
    }
    .correct-tag {
      font-size: 8.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #15803D;
      background: #DCFCE7;
      padding: 1.5px 6px;
      border-radius: 3px;
    }
    .opt-exp {
      font-size: 9.8px;
      line-height: 1.4;
      color: #475569;
    }
    .opt-row.correct .opt-exp {
      color: #166534;
    }

    /* Pearl / General Explanation */
    .pearl-box {
      background: #F0FDFA;
      border-left: 3px solid #0F766E;
      border-radius: 0 5px 5px 0;
      padding: 8px 11px;
      display: flex;
      flex-direction: column;
      gap: 2.5px;
    }
    .pearl-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9.5px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #0F766E;
    }
    .pearl-text {
      font-size: 10px;
      line-height: 1.42;
      color: #134E4A;
    }

    /* Öncül mini list */
    .oncul-grid {
      display: flex;
      flex-direction: column;
      gap: 3px;
      background: #F8FAFC;
      padding: 7px 10px;
      border-radius: 5px;
      border-left: 2.5px solid #3730A3;
    }
    .oncul-line {
      font-size: 10.2px;
      color: #1E293B;
      display: flex;
      gap: 6px;
    }
    .oncul-line strong {
      font-family: 'JetBrains Mono', monospace;
      color: #3730A3;
      min-width: 20px;
    }

    .footer {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      font-size: 9px;
      color: #64748B;
    }`,
`@page {
      size: 297mm 210mm;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #F8FAFC;
      color: #0F172A;
      width: 1194px;
      height: 834px;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .page {
      width: 1194px;
      height: 834px;
      padding: 26px 34px 22px 34px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #F8FAFC;
    }

    /* Top Bar */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 12px;
      border-bottom: 1.5px solid #CBD5E1;
      margin-bottom: 18px;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-pill {
      background: #0F766E;
      color: #FFFFFF;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 4px 9px;
      border-radius: 5px;
    }
    .course-name {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 15px;
      font-weight: 800;
      color: #0F172A;
    }
    .topbar-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .model-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      font-weight: 600;
      color: #0F766E;
      background: #CCFBF1;
      padding: 3.5px 9px;
      border-radius: 5px;
    }
    .counter-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 600;
      color: #334155;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      padding: 3.5px 10px;
      border-radius: 5px;
    }

    /* Main Split Layout */
    .split {
      display: grid;
      grid-template-columns: 1.12fr 0.88fr;
      gap: 22px;
      flex: 1;
      min-height: 0;
    }

    /* Left Panel: Question */
    .question-panel {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
    }
    .q-header {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .meta-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .chip {
      font-size: 10.5px;
      font-weight: 600;
      color: #334155;
      background: #F1F5F9;
      padding: 3.5px 9px;
      border-radius: 5px;
    }
    .chip.year {
      font-family: 'JetBrains Mono', monospace;
      color: #0F766E;
      background: #F0FDFA;
      border: 1px solid #CCFBF1;
    }
    .chip.type {
      color: #0369A1;
      background: #E0F2FE;
    }
    .chip.prof {
      color: #475569;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
    }

    .q-stem {
      font-size: 14px;
      line-height: 1.55;
      color: #0F172A;
      font-weight: 500;
    }

    /* Ordering list */
    .order-box {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-left: 3.5px solid #0369A1;
      border-radius: 0 8px 8px 0;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .order-item {
      display: flex;
      align-items: baseline;
      gap: 10px;
      font-size: 12.5px;
      line-height: 1.45;
      color: #1E293B;
    }
    .order-num {
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
      font-size: 11.5px;
      color: #0369A1;
      background: #E0F2FE;
      width: 22px;
      height: 22px;
      min-width: 22px;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    /* Options with Pencil-friendly spacing */
    .options-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 10px;
    }
    .opt-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      background: #FAFBFD;
    }
    .opt-letter {
      width: 24px;
      height: 24px;
      min-width: 24px;
      border-radius: 50%;
      border: 1.5px solid #94A3B8;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11px;
      font-weight: 700;
      color: #334155;
      background: #FFFFFF;
    }
    .opt-label {
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      font-weight: 600;
      color: #0F172A;
      letter-spacing: 0.02em;
    }
    .opt-sub {
      font-size: 11.5px;
      color: #64748B;
      margin-left: auto;
    }

    /* Right Panel: Answer + Dot-Grid Notes */
    .right-panel {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-height: 0;
    }
    .answer-card {
      background: #FFFFFF;
      border: 1px solid #BBF7D0;
      border-radius: 12px;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
    }
    .answer-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 9px;
      border-bottom: 1px solid #DCFCE7;
    }
    .answer-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #15803D;
      color: #FFFFFF;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 6px;
    }
    .answer-seq {
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: #15803D;
    }
    .exp-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #0F766E;
    }
    .exp-body {
      font-size: 12px;
      line-height: 1.52;
      color: #1E293B;
    }
    .distractor-note {
      background: #F8FAFC;
      border-left: 3px solid #94A3B8;
      padding: 8px 11px;
      border-radius: 0 6px 6px 0;
      font-size: 11px;
      line-height: 1.45;
      color: #475569;
    }

    /* Dot-grid Tablet Note Area */
    .notes-card {
      flex: 1;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 12px;
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background-image: radial-gradient(#CBD5E1 1.1px, transparent 1.1px);
      background-size: 18px 18px;
      background-position: 10px 10px;
    }
    .notes-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: rgba(255, 255, 255, 0.92);
      padding: 4px 8px;
      border-radius: 5px;
      border: 1px solid #E2E8F0;
      align-self: stretch;
    }
    .notes-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      color: #334155;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .notes-hint {
      font-size: 10px;
      color: #64748B;
    }

    /* Footer */
    .footer {
      margin-top: 12px;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748B;
    }`,
`@page {
      size: 297mm 210mm;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #F1F5F9;
      color: #0F172A;
      width: 1194px;
      height: 834px;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }
    .page {
      width: 1194px;
      height: 834px;
      padding: 24px 30px 20px 30px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #F1F5F9;
    }

    /* Header */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-pill {
      background: #0F172A;
      color: #FFFFFF;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 4px 9px;
      border-radius: 5px;
    }
    .title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 15px;
      font-weight: 800;
      color: #0F172A;
    }
    .topbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .model-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      font-weight: 600;
      color: #0F766E;
      background: #CCFBF1;
      padding: 3.5px 9px;
      border-radius: 5px;
    }
    .page-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      font-weight: 600;
      color: #475569;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      padding: 3.5px 9px;
      border-radius: 5px;
    }

    /* 2x2 Card Grid */
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 14px;
      flex: 1;
      min-height: 0;
    }
    .card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 15px 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 8px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      min-height: 0;
    }
    .card-top {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .meta-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding-bottom: 7px;
      border-bottom: 1px solid #F1F5F9;
    }
    .meta-left {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }
    .q-num {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 10.5px;
      font-weight: 800;
      color: #FFFFFF;
      background: #0F766E;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .m-chip {
      font-size: 9.5px;
      font-weight: 600;
      color: #334155;
      background: #F1F5F9;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .m-chip.year {
      font-family: 'JetBrains Mono', monospace;
      color: #0F766E;
      background: #F0FDFA;
    }
    .prof-name {
      font-size: 9.5px;
      color: #64748B;
      font-weight: 500;
      white-space: nowrap;
    }

    .stem {
      font-size: 11.5px;
      line-height: 1.46;
      color: #0F172A;
      font-weight: 500;
    }

    /* Compact options grid inside card */
    .opts-compact {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5px 10px;
    }
    .opts-stack {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .opt-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      color: #1E293B;
      padding: 3px 6px;
      border-radius: 4px;
      background: #FAFBFD;
      border: 1px solid #F1F5F9;
    }
    .opt-item.is-correct {
      background: #F0FDF4;
      border-color: #86EFAC;
      color: #14532D;
      font-weight: 600;
    }
    .opt-dot {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 9.5px;
      font-weight: 700;
      color: #475569;
      min-width: 14px;
    }
    .opt-item.is-correct .opt-dot {
      color: #15803D;
    }

    /* Öncül mini */
    .mini-oncul {
      background: #F8FAFC;
      border-left: 2.5px solid #3730A3;
      padding: 5px 9px;
      border-radius: 0 4px 4px 0;
      font-size: 10.5px;
      line-height: 1.4;
      color: #1E293B;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    /* Missing / Klasik box */
    .klasik-box {
      background: #FFFBEB;
      border: 1px dashed #FCD34D;
      border-radius: 6px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .klasik-tag {
      font-size: 9.5px;
      font-weight: 700;
      color: #B45309;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .klasik-text {
      font-size: 10.8px;
      line-height: 1.42;
      color: #78350F;
    }

    /* Card Bottom Answer Footer */
    .card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 6px 10px;
      border-radius: 6px;
      background: #F0FDFA;
      border: 1px solid #CCFBF1;
    }
    .card-foot.amber {
      background: #FEF3C7;
      border-color: #FDE68A;
    }
    .foot-ans {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 10.5px;
      font-weight: 800;
      color: #0F766E;
      white-space: nowrap;
    }
    .card-foot.amber .foot-ans {
      color: #B45309;
    }
    .foot-note {
      font-size: 10px;
      color: #134E4A;
      line-height: 1.35;
      text-align: right;
    }
    .card-foot.amber .foot-note {
      color: #78350F;
    }

    .footer {
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      font-size: 9.5px;
      color: #64748B;
    }`
]
