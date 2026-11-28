from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import ExperimentProject, ExperimentSample, ExperimentStage, User, Workflow
from ..schemas import ProjectCreate

router = APIRouter(prefix="/api/experiments", tags=["Experiments"])


def _project_dict(p: ExperimentProject) -> dict:
    return {
        "id": p.id, "name": p.name, "researcher": p.researcher, "objective": p.objective,
        "experiment_date": str(p.experiment_date) if p.experiment_date else None,
        "status": p.status, "created_at": str(p.created_at), "org_id": p.org_id,
        "samples": [
            {"id": s.id, "sample_type": s.sample_type, "nucleic_acid_type": s.nucleic_acid_type,
             "count": s.count, "replicates": s.replicates, "controls": s.controls,
             "sample_volume_ul": s.sample_volume_ul, "notes": s.notes}
            for s in p.samples
        ],
        "stages": [
            {"id": st.id, "workflow_id": st.workflow_id, "protocol_id": st.protocol_id,
             "selected_product_id": st.selected_product_id, "configuration": st.configuration,
             "sequence": st.sequence}
            for st in p.stages
        ],
    }


@router.post("", status_code=201)
def create_experiment(payload: ProjectCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = ExperimentProject(
        owner_id=user.id, org_id=payload.org_id or user.org_id, name=payload.name,
        researcher=payload.researcher, objective=payload.objective,
        experiment_date=payload.experiment_date,
    )
    db.add(project)
    db.flush()
    for sample in payload.samples:
        db.add(ExperimentSample(
            project_id=project.id,
            sample_type=sample.get("sample_type", "unknown"),
            nucleic_acid_type=sample.get("nucleic_acid_type"),
            count=int(sample.get("count", 1)),
            replicates=int(sample.get("replicates", 1)),
            controls=int(sample.get("controls", 0)),
            sample_volume_ul=sample.get("sample_volume_ul"),
            notes=sample.get("notes"),
        ))
    for idx, stage in enumerate(payload.stages, start=1):
        db.add(ExperimentStage(
            project_id=project.id,
            workflow_id=stage.get("workflow_id"),
            protocol_id=stage.get("protocol_id"),
            selected_product_id=stage.get("selected_product_id"),
            configuration=stage.get("configuration", {}),
            sequence=stage.get("sequence", idx),
        ))
    db.commit()
    db.refresh(project)
    return _project_dict(project)


@router.get("")
def list_experiments(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(ExperimentProject)
    if user.role != "admin":
        query = query.filter(ExperimentProject.owner_id == user.id)
    return [_project_dict(p) for p in query.order_by(ExperimentProject.created_at.desc()).all()]


@router.get("/{project_id}")
def get_experiment(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = db.query(ExperimentProject).filter(ExperimentProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Experiment not found")
    if user.role != "admin" and project.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return _project_dict(project)


@router.patch("/{project_id}")
def update_experiment(project_id: int, payload: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Allows changing sample counts and settings without recreating the experiment."""
    project = db.query(ExperimentProject).filter(ExperimentProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Experiment not found")
    if user.role != "admin" and project.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    for key in ("name", "researcher", "objective", "status"):
        if key in payload:
            setattr(project, key, payload[key])
    for sample_data in payload.get("samples", []):
        sample = db.query(ExperimentSample).filter(
            ExperimentSample.id == sample_data.get("id"), ExperimentSample.project_id == project_id
        ).first()
        if sample:
            for key in ("count", "replicates", "controls", "sample_volume_ul", "sample_type"):
                if key in sample_data:
                    setattr(sample, key, sample_data[key])
    for stage_data in payload.get("stages", []):
        stage = db.query(ExperimentStage).filter(
            ExperimentStage.id == stage_data.get("id"), ExperimentStage.project_id == project_id
        ).first()
        if stage:
            for key in ("protocol_id", "selected_product_id", "configuration"):
                if key in stage_data:
                    setattr(stage, key, stage_data[key])
    db.commit()
    db.refresh(project)
    return _project_dict(project)


@router.post("/{project_id}/stages", status_code=201)
def add_stage(project_id: int, payload: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = db.query(ExperimentProject).filter(ExperimentProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Experiment not found")
    if user.role != "admin" and project.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    workflow = db.query(Workflow).filter(Workflow.code == payload.get("workflow_code")).first()
    stage = ExperimentStage(
        project_id=project_id, workflow_id=workflow.id if workflow else payload.get("workflow_id"),
        protocol_id=payload.get("protocol_id"), selected_product_id=payload.get("selected_product_id"),
        configuration=payload.get("configuration", {}), sequence=payload.get("sequence", len(project.stages) + 1),
    )
    db.add(stage)
    db.commit()
    db.refresh(stage)
    return {"id": stage.id, "workflow_id": stage.workflow_id, "sequence": stage.sequence}
