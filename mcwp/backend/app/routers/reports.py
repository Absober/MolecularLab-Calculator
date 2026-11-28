from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.auth import require_role
from app.database import get_db
from app.models import Calculation, ExperimentProject, Product, Protocol, Report, User
from app.reports.generators import generate_excel, generate_pdf
from app.schemas import ReportCreateRequest
from app.serializers import calculation_to_dict

router = APIRouter(prefix="/api", tags=["Reports"])


def _experiment_or_404(db: Session, experiment_id: int) -> ExperimentProject:
    experiment = db.query(ExperimentProject).filter(ExperimentProject.id == experiment_id).first()
    if not experiment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experiment not found")
    return experiment


def _build_report_payload(
    db: Session,
    experiment: ExperimentProject,
    calculation_id: int | None = None,
) -> dict:
    calculation = None
    if calculation_id is not None:
        calculation = db.query(Calculation).filter(
            Calculation.id == calculation_id,
            Calculation.project_id == experiment.id,
        ).first()
        if not calculation:
            raise HTTPException(status_code=404, detail="Calculation not found for this experiment")
    else:
        calculation = max(experiment.calculations, key=lambda c: c.id, default=None)

    calc_data = calculation_to_dict(calculation, detailed=True) if calculation else {}
    result = calc_data.get("result") or {}
    costs = result.get("totals") or result.get("costs") or {}
    if not costs and calculation:
        costs = {
            "subtotal_usd": calculation.totals_usd,
            "subtotal_tzs": calculation.totals_tzs,
            "total_usd": calculation.totals_usd,
            "total_tzs": calculation.totals_tzs,
            "cost_per_sample_usd": calculation.cost_per_sample_usd,
            "cost_per_sample_tzs": calculation.cost_per_sample_tzs,
            "exchange_rate": calculation.exchange_rate_value,
            "exchange_rate_date": str(calculation.exchange_rate_date) if calculation.exchange_rate_date else None,
        }

    items = calc_data.get("items") or costs.get("line_items") or []
    if not items:
        for stage in experiment.stages:
            product = db.query(Product).filter(Product.id == stage.selected_product_id).first() if stage.selected_product_id else None
            if not product:
                continue
            price = product.prices[0] if product.prices else None
            unit_cost = price.amount if price else 0
            items.append({
                "name": product.name,
                "manufacturer": product.manufacturer.name if product.manufacturer else None,
                "catalogue_number": product.catalogue_number,
                "quantity_required": None,
                "packs_required": None,
                "pack_size": product.pack_quantity,
                "unit_cost_usd": unit_cost if price and price.currency_code == "USD" else 0,
                "line_cost_usd": unit_cost if price and price.currency_code == "USD" else 0,
                "line_cost_tzs": unit_cost * (costs.get("exchange_rate") or 0) if price and price.currency_code == "USD" else 0,
                "source": price.price_source if price else "no price recorded",
            })

    warnings = result.get("warnings") or []
    for stage in experiment.stages:
        protocol = db.query(Protocol).filter(Protocol.id == stage.protocol_id).first() if stage.protocol_id else None
        product = db.query(Product).filter(Product.id == stage.selected_product_id).first() if stage.selected_product_id else None
        if product and product.verification_status != "verified":
            warnings.append({
                "severity": "warning",
                "field": "product",
                "message": f"Product '{product.name}' has verification status '{product.verification_status}'. Confirm the manufacturer datasheet.",
            })
        if protocol and protocol.verification_status != "verified":
            warnings.append({
                "severity": "warning",
                "field": "protocol",
                "message": f"Protocol '{protocol.name}' has verification status '{protocol.verification_status}'. Confirm all specifications.",
            })

    stage_names = []
    for stage in experiment.stages:
        workflow = stage.workflow
        product = db.query(Product).filter(Product.id == stage.selected_product_id).first() if stage.selected_product_id else None
        protocol = db.query(Protocol).filter(Protocol.id == stage.protocol_id).first() if stage.protocol_id else None
        stage_names.append(
            f"{stage.sequence}. {workflow.name if workflow else 'Stage'}"
            f" — kit: {product.name if product else '(not selected)'}"
            f" — protocol: {protocol.name if protocol else '(not selected)'}"
        )

    sample_summary = "; ".join(
        f"{s.count} × {s.sample_type} ({s.nucleic_acid_type or 'NA type not set'}), "
        f"{s.replicates} replicates, {s.controls} controls"
        for s in experiment.samples
    )

    metadata = [
        ("Project ID", experiment.id),
        ("Researcher", experiment.researcher or "—"),
        ("Experiment date", str(experiment.experiment_date) if experiment.experiment_date else "—"),
        ("Status", experiment.status),
        ("Calculation", calc_data.get("name") or "No saved calculation"),
        ("Workflow", calc_data.get("workflow_code") or "—"),
        ("Samples", sample_summary or "—"),
    ]
    if stage_names:
        metadata.append(("Stages", " | ".join(stage_names)))

    return {
        "title": experiment.name,
        "metadata": metadata,
        "overview": experiment.objective or "Experiment planning report generated from saved MCWP project data.",
        "items": items,
        "costs": costs,
        "warnings": warnings,
    }


def _save_report(db: Session, experiment, payload, report_type: str, content: bytes, current_user: User) -> dict:
    report = Report(
        experiment_id=experiment.id,
        calculation_id=payload.calculation_id,
        report_type=report_type,
        file_format="pdf" if report_type == "pdf" else "xlsx",
        filename=payload.filename or f"{experiment.name.replace(' ', '_')}_report.{'pdf' if report_type == 'pdf' else 'xlsx'}",
        content=content,
        generated_by=current_user.id,
        owner_id=current_user.id,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return {
        "id": report.id,
        "experiment_id": report.experiment_id,
        "calculation_id": report.calculation_id,
        "report_type": report.report_type,
        "filename": report.filename,
        "download_url": f"/api/reports/{report.id}/download",
        "generated_at": report.generated_at.isoformat(),
    }


@router.post("/reports/pdf", status_code=status.HTTP_201_CREATED)
def create_pdf_report(
    payload: ReportCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "lab_manager", "manager", "researcher")),
):
    experiment = _experiment_or_404(db, payload.experiment_id)
    content = generate_pdf(_build_report_payload(db, experiment, payload.calculation_id))
    return _save_report(db, experiment, payload, "pdf", content, current_user)


@router.post("/reports/excel", status_code=status.HTTP_201_CREATED)
def create_excel_report(
    payload: ReportCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "lab_manager", "manager", "researcher")),
):
    experiment = _experiment_or_404(db, payload.experiment_id)
    content = generate_excel(_build_report_payload(db, experiment, payload.calculation_id))
    return _save_report(db, experiment, payload, "excel", content, current_user)


@router.get("/reports")
def list_reports(
    experiment_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "lab_manager", "manager", "researcher")),
):
    query = db.query(Report)
    if experiment_id is not None:
        query = query.filter(Report.experiment_id == experiment_id)
    reports = query.order_by(Report.generated_at.desc()).all()
    return [
        {
            "id": report.id,
            "experiment_id": report.experiment_id,
            "calculation_id": report.calculation_id,
            "report_type": report.report_type,
            "filename": report.filename,
            "generated_at": report.generated_at.isoformat(),
            "download_url": f"/api/reports/{report.id}/download",
        }
        for report in reports
    ]


@router.get("/reports/{report_id}/download")
def download_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin", "lab_manager", "manager", "researcher")),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report or not report.content:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    if report.report_type == "pdf":
        media_type = "application/pdf"
    elif report.report_type == "excel":
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        media_type = "application/octet-stream"
    return Response(
        content=report.content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{report.filename}"'},
    )
