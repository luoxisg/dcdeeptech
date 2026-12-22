"""Tests for the YAML-driven policy engine."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from pathlib import Path

import pytest
from policy.engine import PolicyEngine


@pytest.fixture
def engine():
    rules_path = Path(__file__).resolve().parent.parent / "config" / "transfer_rules.yaml"
    assert rules_path.exists(), "tests must exercise the real transfer_rules.yaml"
    return PolicyEngine(rules_path=rules_path)


def _eval(engine, data_class):
    return engine.evaluate(tenant_id="t-test", purpose="test", data_class=data_class, model="test-model")


def test_public_routes_to_cq(engine):
    decision = _eval(engine, "PUBLIC")
    assert decision.allow is True
    assert decision.destination_region == "cq"
    assert decision.requires_redaction is False


def test_personal_routes_to_sg_with_redaction(engine):
    decision = _eval(engine, "PERSONAL")
    assert decision.allow is True
    assert decision.destination_region == "sg"
    assert decision.requires_redaction is True


def test_high_risk_is_denied(engine):
    decision = _eval(engine, "HIGH_RISK")
    assert decision.allow is False
    assert decision.deny_reason is not None
